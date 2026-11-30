
import { NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_DURATION,
  criarTokenAdmin,
  validarTokenAdmin
} from "@/lib/adminSession"

export const runtime = "nodejs"

function autorizado(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE)?.value
  return validarTokenAdmin(token)
}

function respostaErro(mensagem: string, status = 400) {
  return NextResponse.json({ error: mensagem }, { status })
}

// LOGIN E SALVAMENTO
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // LOGIN
    if (body.action === "login") {
      const senhaCorreta = process.env.ADMIN_PASSWORD

      if (!senhaCorreta || body.senha !== senhaCorreta) {
        return respostaErro("Senha incorreta.", 401)
      }

      const token = criarTokenAdmin()
      const response = NextResponse.json({ success: true })

      response.cookies.set(ADMIN_COOKIE, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: ADMIN_SESSION_DURATION
      })

      return response
    }

    // SAIR
    if (body.action === "logout") {
      const response = NextResponse.json({ success: true })
      response.cookies.set(ADMIN_COOKIE, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 0
      })
      return response
    }

    if (!autorizado(request)) {
      return respostaErro("Sessão administrativa inválida.", 401)
    }

    // CADASTRAR OU EDITAR PROFISSIONAL
    if (body.action === "salvar") {
      const { id, payload, vinculos } = body

      if (!payload?.nome_completo || !Array.isArray(vinculos) || vinculos.length === 0) {
        return respostaErro("Dados do profissional ou vínculos inválidos.")
      }

      let profissionalId = id

      if (id) {
        const { data, error } = await supabaseAdmin
          .from("profissionais")
          .update({
            ...payload,
            updated_at: new Date().toISOString()
          })
          .eq("id", id)
          .select("id")
          .maybeSingle()

        if (error) throw error
        if (!data) {
          return respostaErro("Profissional não encontrado para atualização.", 404)
        }

        profissionalId = data.id
      } else {
        const { data, error } = await supabaseAdmin
          .from("profissionais")
          .insert([payload])
          .select("id")
          .single()

        if (error) throw error
        profissionalId = data.id
      }

      const { data: antigos, error: erroBusca } = await supabaseAdmin
        .from("vinculos_profissional")
        .select("*")
        .eq("profissional_id", profissionalId)

      if (erroBusca) throw erroBusca

      const { error: erroDelete } = await supabaseAdmin
        .from("vinculos_profissional")
        .delete()
        .eq("profissional_id", profissionalId)

      if (erroDelete) throw erroDelete

      const novosVinculos = vinculos.map((v: any) => ({
        ...v,
        profissional_id: profissionalId
      }))

      const { error: erroInsert } = await supabaseAdmin
        .from("vinculos_profissional")
        .insert(novosVinculos)

      if (erroInsert) {
        if (antigos && antigos.length > 0) {
          await supabaseAdmin
            .from("vinculos_profissional")
            .insert(antigos)
        }
        throw erroInsert
      }

      return NextResponse.json({
        success: true,
        id: profissionalId
      })
    }

    return respostaErro("Ação não reconhecida.")
  } catch (error: any) {
    console.error("ERRO NA API ADMIN:", error)
    return respostaErro(error.message || "Erro interno do servidor.", 500)
  }
}

// VERIFICAR SESSÃO OU CARREGAR PROFISSIONAIS
export async function GET(request: NextRequest) {
  if (!autorizado(request)) {
    return respostaErro("Sessão administrativa inválida.", 401)
  }

  if (request.nextUrl.searchParams.get("dados") === "profissionais") {
    const { data: profissionais, error: erroProfissionais } = await supabaseAdmin
      .from("profissionais")
      .select("*")
      .order("nome_completo")

    if (erroProfissionais) {
      return respostaErro(erroProfissionais.message, 500)
    }

    const { data: vinculos, error: erroVinculos } = await supabaseAdmin
      .from("vinculos_profissional")
      .select("*")

    if (erroVinculos) {
      return respostaErro(erroVinculos.message, 500)
    }

    const lista = (profissionais || []).map(p => ({
      ...p,
      vinculos_profissional: (vinculos || []).filter(
        v => v.profissional_id === p.id
      )
    }))

    return NextResponse.json(lista)
  }

  return NextResponse.json({ authenticated: true })
}

// ALTERAR STATUS
export async function PATCH(request: NextRequest) {
  if (!autorizado(request)) {
    return respostaErro("Sessão administrativa inválida.", 401)
  }

  try {
    const { id, situacao } = await request.json()

    const { data, error } = await supabaseAdmin
      .from("profissionais")
      .update({
        situacao,
        updated_at: new Date().toISOString()
      })
      .eq("id", id)
      .select("id")
      .maybeSingle()

    if (error) throw error
    if (!data) return respostaErro("Profissional não encontrado.", 404)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return respostaErro(error.message || "Erro ao alterar status.", 500)
  }
}

// EXCLUIR PROFISSIONAL
export async function DELETE(request: NextRequest) {
  if (!autorizado(request)) {
    return respostaErro("Sessão administrativa inválida.", 401)
  }

  try {
    const id = request.nextUrl.searchParams.get("id")

    if (!id) return respostaErro("ID não informado.")

    const { error: erroVinculos } = await supabaseAdmin
      .from("vinculos_profissional")
      .delete()
      .eq("profissional_id", id)

    if (erroVinculos) throw erroVinculos

    const { error } = await supabaseAdmin
      .from("profissionais")
      .delete()
      .eq("id", id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return respostaErro(error.message || "Erro ao excluir profissional.", 500)
  }
}

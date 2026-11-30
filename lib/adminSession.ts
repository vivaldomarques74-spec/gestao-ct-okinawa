
import { createHmac, timingSafeEqual } from "crypto"

const COOKIE_NAME = "ctokinawa_admin"
const SESSION_DURATION = 8 * 60 * 60

function getSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET

  if (!secret) {
    throw new Error("ADMIN_SESSION_SECRET não configurada.")
  }

  return secret
}

export function criarTokenAdmin() {
  const payload = {
    role: "admin",
    exp: Math.floor(Date.now() / 1000) + SESSION_DURATION
  }

  const data = Buffer.from(JSON.stringify(payload)).toString("base64url")

  const signature = createHmac("sha256", getSecret())
    .update(data)
    .digest("base64url")

  return `${data}.${signature}`
}

export function validarTokenAdmin(token?: string) {
  if (!token) return false

  try {
    const partes = token.split(".")

    if (partes.length !== 2) return false

    const [data, assinatura] = partes

    const assinaturaEsperada = createHmac("sha256", getSecret())
      .update(data)
      .digest()

    const assinaturaRecebida = Buffer.from(
      assinatura,
      "base64url"
    )

    if (assinaturaRecebida.length !== assinaturaEsperada.length) {
      return false
    }

    if (!timingSafeEqual(assinaturaRecebida, assinaturaEsperada)) {
      return false
    }

    const payload = JSON.parse(
      Buffer.from(data, "base64url").toString("utf8")
    )

    return (
      payload.role === "admin" &&
      Number.isInteger(payload.exp) &&
      payload.exp > Math.floor(Date.now() / 1000)
    )

  } catch {
    return false
  }
}

export const ADMIN_COOKIE = COOKIE_NAME
export const ADMIN_SESSION_DURATION = SESSION_DURATION

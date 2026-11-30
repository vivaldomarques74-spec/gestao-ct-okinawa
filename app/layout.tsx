"use client"

import "./globals.css"
import Topbar from "@/components/Topbar"
import { usePathname } from "next/navigation"
import LoginGuard from "@/components/LoginGuard"

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()

  const isRotaPublicaEscola = pathname?.startsWith("/escolas/") && pathname !== "/escolas" && pathname !== "/escolas/"
  const semMenu = 
    pathname === "/presenca" || 
    pathname === "/parceiro-matricula" ||
    pathname?.startsWith("/parceiros/dashboard") || 
    isRotaPublicaEscola

  return (
    <html lang="pt-br">
      <body className="bg-gray-50 flex flex-col min-h-screen text-gray-800 antialiased">
        <LoginGuard>
          {!semMenu && <Topbar />}
          
          {/* Correção: max-w-[1600px] virou max-w-400 */}
          <main className={`flex-1 ${semMenu ? '' : 'p-4 md:p-6 lg:p-8'} max-w-400 mx-auto w-full overflow-x-hidden`}>
            {children}
          </main>
        </LoginGuard>
      </body>
    </html>
  )
}
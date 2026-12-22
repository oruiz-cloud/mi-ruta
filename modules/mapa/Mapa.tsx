"use client"

import dynamic from "next/dynamic"

// Leaflet usa `window` al importarse: solo puede cargarse en el navegador.
export default dynamic(() => import("./MapaLeaflet"), { ssr: false })

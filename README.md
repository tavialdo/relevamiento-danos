# Relevamiento de Daños

App de campo para emergencias eléctricas por temporal. Se instala en Android y iPhone y funciona sin señal.

- **Vi una falla:** foto, dibujo de la falla y enviar. Con GPS, lector de código de barras del medidor y alimentador más cercano.
- **Soy cuadrilla:** trabajos en orden, un botón por paso, cierre con foto y materiales.
- **Despacho:** mapa, asignación a la cuadrilla más cercana y aviso por WhatsApp.
- **Mapa en vivo:** cómo va la emergencia, con repetición hora por hora.

## Cómo se entra

Hace falta un **enlace de invitación** (o su código QR) que reparte Despacho. Este repositorio contiene solo las pantallas: no tiene datos, ni la dirección del servidor, ni claves. **No subas nunca acá un enlace de invitación.**

## Actualizar

Al cambiar cualquier archivo, subí el número `VER` en `sw.js`. Los celulares ofrecen la versión nueva la próxima vez que se abre la app.

Elaborado por el Ing. Gustavo Casco. Usa Leaflet, Leaflet.markercluster, ZXing, qrcode-generator y la tipografía Barlow. Mapas © colaboradores de OpenStreetMap y Esri.

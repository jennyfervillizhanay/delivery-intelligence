# Identidad y sistema visual

Referencia prioritaria: logotipo Editorial aportado por la propietaria del proyecto. Se conserva el original en `frontend/public/brand/editorial-reference.webp`. El maestro único es `backend/app/assets/symbol.svg`, trazado desde la referencia aprobada. Conserva los dos segmentos superiores, facetas y degradados muestreados, base champagne, núcleo marfil y espacios negativos. Una superficie grafito proporciona contraste en ambos temas. `frontend/scripts/prepare-brand.mjs` genera los recursos públicos antes de construir; el PDF interpreta los polígonos y degradados del mismo maestro. Las variantes horizontales adaptan el texto al fondo. La revisión de fidelidad del trazado queda sujeta a aprobación visual.

| Token | Claro | Oscuro |
|---|---|---|
| Fondo | #F7F5F2 | #17191A |
| Navegación | #F1EFEB | #1B1D1E |
| Superficie | #FFFFFF | #202324 |
| Superficie elevada | #F5F3EF | #292C2D |
| Texto | #202326 | #F4F2EE |
| Secundario | #62676B | #B3B7B8 |
| Borde | #DDDAD5 | #363A3B |
| Cobre | #B46D5B | #C78370 |
| Verde mineral | #52675D | #829B89 |
| Champagne | #CCAD87 | #CCAD87 |
| Mineral | #8B9198 | #8B9198 |

Los enlaces de texto claro usan #975340 para alcanzar contraste suficiente con fondo blanco. No cambia el isotipo. Los estados incluyen etiqueta textual y no dependen solo de color. Recharts usa los mismos significados de PV, EV y AC en ambos temas.

Manrope para marca y títulos, IBM Plex Sans para interfaz y Plex Mono para referencias técnicas; fuentes alojadas localmente. Los números usan presentación regional es-ES y números tabulares en datos. Radios 7–8 px en controles y 12 px en paneles. Iconos Lucide de trazo uniforme. Se respeta movimiento reducido.

La navegación se contrae en escritorio y abre un panel en móvil. Las tablas amplias usan desplazamiento horizontal. Los gráficos principales tienen alternativa tabular. Los diálogos nativos confinan el foco y permiten Escape. El buscador global admite Cmd/Ctrl+K.

La comprobación automática con axe y la matriz responsive no sustituyen una auditoría WCAG completa. La emulación de reflujo al 200 % tampoco equivale a una revisión manual con el zoom nativo y lector de pantalla. Consulta la cobertura efectiva en testing.md.

La navegación expandida mide 232 px (240 px en pantallas grandes); su control se alinea con la marca y la preferencia se persiste. Cobre para selección, grafito/champagne para acción principal y verde controlado para semántica. Los tokens definen cuerpo 14 px, tablas 13 px, metadatos 12 px, paneles 16 px y título 28 px. Fechas DD/MM/AAAA, EUR con céntimos y signo menos tipográfico; números tabulares. Portafolio compara inversiones y Proyectos permite entrar a las fichas individuales.

La tabla mantiene encabezados y proyecto fijos en escritorio; en móvil libera la primera columna para no tapar el resto. Incluye flechas y región desplazable accesible por teclado. Tooltips se ajustan al viewport y los modales restauran el foco al cerrar.

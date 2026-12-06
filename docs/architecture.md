# Arquitectura

```mermaid
flowchart LR
  Browser[React / TypeScript] --> Nginx[Nginx / API proxy]
  Nginx --> API[FastAPI]
  API --> Auth[Sesiones / permisos / CSRF]
  API --> Engine[Motor EVM y operativo]
  API --> ETL[Validación CSV y XLSX]
  API --> Reporting[PDF / XLSX / CSV / ZIP]
  Engine --> DB[(PostgreSQL 17)]
  ETL --> DB
  Auth --> DB
  API --> GH[GitHub Issues / solo lectura]
```

El navegador usa una cookie HttpOnly. TanStack Query gestiona las consultas e invalida la caché tras cambios. El dominio analítico reside en `analytics.py`; todas las rutas y exportaciones utilizan ese motor. El ETL valida antes de persistir y conserva errores por lote. Los importes se almacenan como NUMERIC(16,2).

Docker Compose crea una red y un volumen exclusivos. La base no publica un puerto al host. API 8092 y web 5192 se enlazan únicamente a loopback. Los contenedores de ProjectOps no se modifican. No se comparten credenciales, redes ni volúmenes.

El frontend usa rutas separadas. La tabla y los gráficos ofrecen detalles textuales y acceso a los proyectos. La API publica su contrato OpenAPI en `/api/docs`.

Límites de arquitectura: un proceso API, limitador de acceso en memoria, consultas sin caché analítica distribuida y validación de archivos síncrona acotada. Para varios workers se necesita un limitador compartido. La exportación dimensional es un producto de intercambio; no existe un almacén analítico independiente ni Power BI Service activo.

`quality.py` separa reglas del conjunto analítico y validaciones de lotes; `sources.py` gestiona el registro y actualidad; `report_builder.py` comparte un dataset tipado entre previsualización y formatos. `brand.py` consume el SVG maestro para PDF. La interfaz extrae filtros, acceso, tabla, diálogos y formateadores comunes en módulos específicos; Configuración usa categorías secundarias en una única ruta. No se han añadido dependencias para estos cambios.

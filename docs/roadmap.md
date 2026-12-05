# Alcance y trabajo pendiente

La versión 0.1.0 permite un recorrido local completo desde datos persistentes e importación hasta indicadores y exportación. La especificación maestra describe un alcance empresarial mayor.

Pendiente antes de considerar cumplida toda la especificación:

- Libro de costes transaccionales y costes comprometidos, gestión versionada de líneas base, normalización relacional de departamentos/programas/equipos y warehouse materializado.
- Alta y mantenimiento de proyectos y fuentes desde interfaz. El importador actual añade snapshots a proyectos existentes; no crea proyectos ni importa entregables operativos.
- Agrupación analítica y selección múltiple de proyectos/departamentos en la tabla. Programa y estado admiten selección múltiple en filtros avanzados; no hay filtro por fuente.
- Catálogo separado de informes financieros, operativos y calidad con selección de métricas; actualmente existe un informe combinado y filtrable.
- Programador de informes, historial de ejecuciones y entrega por correo con infraestructura real.
- Conexión GitHub real con permisos autorizados; interfaz de consulta detallada de las incidencias sincronizadas. No existen Jira, Azure DevOps ni conexión activa con ProjectOps.
- PBIX verificable en Power BI Desktop y publicación Power BI Service. Se entregan datos dimensionales y medidas DAX documentadas.
- Idiomas o regiones editables, densidad configurable, administración de roles/departamentos existente y permisos por proyecto u organización. La versión actual está fijada a español, Europe/Madrid y EUR por defecto.
- SLA de actualización por fuente, política de advertencias separada de errores y configuración analítica corporativa compartida.
- Auditoría manual completa de accesibilidad y 200 %, pruebas de carga, pentest, observabilidad, recuperación y despliegue externo.
- Aprobación de fidelidad del logotipo vectorizado, temas y presentación final por la propietaria.

No se muestran módulos vacíos ni conectores activos ficticios. La programación de informes no tiene una ruta de apariencia funcional. Cada ampliación debe incluir migración, permisos, datos verificables, prueba funcional y revisión visual.

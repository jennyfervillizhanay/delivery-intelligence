# Alcance y trabajo pendiente

La versión 0.2.0 mantiene el motor y los datos de 0.1.0 y amplía fuentes, calidad, informes, perfil y navegación. Las verificaciones efectivas y sus límites se describen en testing.md.

Pendiente para un alcance empresarial mayor:

- Libro de costes transaccionales y comprometidos, líneas base versionadas, normalización relacional de programas/equipos y warehouse materializado.
- Alta y mantenimiento de proyectos. El importador añade snapshots a proyectos existentes; no crea proyectos ni importa entregables operativos.
- Agregaciones adicionales y selección múltiple de departamentos/proyectos. Programa y estado admiten multiselección; la tabla permite exportar una selección de filas.
- Programador de informes y entrega por correo con infraestructura real. El historial actual acredita generación, no conserva los binarios.
- Conexión GitHub real autorizada y consulta ampliada de incidencias. Las pruebas usan un cliente controlado. No existen Jira, Azure DevOps ni conexión activa con ProjectOps.
- PBIX verificable en Power BI Desktop y publicación Power BI Service. Se entregan datos dimensionales y medidas DAX documentadas.
- Idiomas/regiones editables, gestión de roles y departamentos, permisos por proyecto u organización y configuración analítica corporativa compartida. Los roles actuales tienen un alcance de lectura global.
- Auditoría manual con lector de pantalla y zoom nativo al 200 %, pruebas de carga, pentest, observabilidad y recuperación probada en otro entorno.
- HTTPS, secretos externos, limitador distribuido, política de conservación y copias cifradas para despliegue empresarial.
- Revisión final de la propietaria de la fidelidad del logotipo vectorizado, temas y presentación. Publicación solo con autorización.

No se presentan módulos vacíos ni conectores activos ficticios. Cada ampliación debe incluir permisos, migraciones cuando correspondan, datos verificables y pruebas proporcionadas a su riesgo.

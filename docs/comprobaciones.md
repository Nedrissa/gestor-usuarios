# Comprobaciones manuales

Ejecuta `node --test` para las reglas de negocio y utiliza esta lista para revisar la interfaz.

| Caso | Acción | Resultado esperado |
| --- | --- | --- |
| Alta | Crear un perfil válido | Aparece en primer lugar con la ordenación «Más recientes» |
| Obligatorios | Enviar el formulario vacío | Se señalan los campos pendientes |
| Correo repetido | Reutilizar un correo existente | Mensaje claro y directorio sin cambios |
| Edición | Cambiar nombre o departamento | Ficha y actividad actualizadas |
| Sin cambios | Guardar sin modificar campos | No se añade actividad |
| Búsqueda | Buscar `LUCIA` | Encuentra a Lucía |
| Filtros | Combinar rol Lector y estado Activo | Solo aparecen perfiles que cumplen ambas condiciones |
| Paginación | Avanzar con los ocho ejemplos | La segunda página muestra dos perfiles |
| Sin resultados | Buscar `zzsinresultado` | Mensaje y botón para limpiar filtros |
| Baja cancelada | Abrir la confirmación y cancelar | Se conserva el perfil |
| Deshacer | Eliminar un perfil y deshacer antes de 15 segundos | Se restaura sin borrar otros cambios |
| Último administrador | Desactivar uno y después intentar desactivar el otro | Se rechaza el segundo cambio |
| Texto seguro | Usar `<script>alert(1)</script>` como nombre | Aparece como texto, sin ejecutarse |
| Persistencia | Recargar tras editar | Se conservan los cambios si el navegador permite almacenamiento |
| Exportación | Exportar JSON | Descarga una copia con versión, perfiles y actividad |
| Importación | Restaurar una copia válida | Pide confirmación antes de sustituir los datos |
| Copia dañada | Importar un archivo que no sea JSON válido | Error y datos actuales conservados |
| Teclado | Navegar con Tab y cerrar diálogos con Escape | Foco visible y diálogo cerrado |
| Móvil | Probar a 390 px de ancho | Los formularios caben; la tabla tiene desplazamiento horizontal propio |

Estos son criterios de comprobación, no una certificación de compatibilidad con todos los navegadores. Las ejecuciones reales de las pruebas automáticas se pueden consultar en GitHub Actions.

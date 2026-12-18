# Aprendizaje y uso de IA

La versión inicial se ha preparado con un asistente de IA para organizar la arquitectura, escribir código, proponer pruebas y redactar documentación. El repositorio declara este proceso y se presenta como un proyecto de aprendizaje.

## Qué puedes explicar al enseñar el proyecto

1. El formulario llama a `createUser` o `editUser` y solo guarda el resultado si la operación es válida.
2. La lógica compara correos normalizados para impedir duplicados.
3. La regla del último administrador se comprueba tanto al editar como al eliminar.
4. La lista filtra y ordena una copia de los datos; la paginación se ajusta al número de resultados.
5. El historial local y los roles de esta demo no equivalen a seguridad de servidor.
6. Un almacenamiento local puede fallar; el aviso y la exportación ayudan a conservar el trabajo.

## Mejoras pequeñas para practicar

- Añadir un filtro de departamento y su prueba.
- Permitir elegir seis o doce perfiles por página.
- Añadir una descripción opcional al perfil, con validación y un límite de longitud.
- Probar un cambio de interfaz con teclado y en móvil, y documentar el resultado.

La aplicación no llama a servicios de IA en ejecución. Haber utilizado un asistente durante el desarrollo es distinto de integrar agentes de IA en el producto.

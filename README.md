# Nexo · Gestión de usuarios

Un directorio interactivo para practicar **altas, edición, bajas, roles y estados de usuarios**. Proyecto de portfolio de **Libia María López Ballesta**, estudiante de Desarrollo de Aplicaciones Web.

**[Probar la demo](https://Nedrissa.github.io/gestor-usuarios/)** · [Modelo de datos](docs/modelo-datos.md) · [Comprobaciones manuales](docs/comprobaciones.md)

## Funcionalidades

- Crear perfiles con nombre, correo, departamento, rol y estado.
- Editar sus datos y consultar una ficha con fecha de alta y último cambio.
- Rechazar correos duplicados, incluso si cambian las mayúsculas o los espacios exteriores.
- Buscar sin distinguir tildes; filtrar por rol y estado y ordenar por nombre o fecha.
- Paginar el directorio, con seis perfiles por página.
- Mantener al menos un administrador activo.
- Confirmar las eliminaciones y ofrecer **Deshacer** durante 15 segundos.
- Registrar las últimas cien operaciones y mostrar las cinco más recientes.
- Guardar cambios en el navegador; exportar y restaurar copias JSON validadas.
- Recuperar ocho perfiles ficticios mediante «Restablecer demo».

## Qué gestiona exactamente

La aplicación administra **fichas de usuarios**. Los roles son datos del modelo: no conceden permisos reales y no sustituyen una autorización de servidor. No crea cuentas de acceso, no envía invitaciones y no contiene contraseñas.

Es una demo de un solo navegador, con almacenamiento local. No se conecta a una base de datos ni sincroniza dispositivos o pestañas. Si borras los datos del navegador, necesitarás una copia JSON para recuperar el trabajo. Utiliza datos ficticios.

## Recorrido para probarla

1. Añade a `Laura García`, con `laura@example.invalid`, rol **Agente** y estado **Activo**.
2. Intenta añadir otra ficha con el mismo correo y comprueba el mensaje de validación.
3. Abre el perfil, cambia el departamento y revisa la actividad reciente.
4. Busca `LUCIA` para encontrar a Lucía aunque omitas la tilde.
5. Elimina un perfil de ejemplo y pulsa **Deshacer**.
6. Recarga para comprobar la persistencia; exporta una copia para conservarla.
7. Filtra por administradores, desactiva uno y comprueba que la demo protege al último activo.

## Ejecutar en local

Requisito: **Node.js 22 o superior**. No requiere instalar paquetes.

```bash
git clone https://github.com/Nedrissa/gestor-usuarios.git
cd gestor-usuarios
node server.mjs
```

Abre http://127.0.0.1:4175. También puedes usar un servidor estático de tu editor. Sirve los archivos por HTTP; abrir `index.html` con `file://` puede bloquear los módulos JavaScript.

## Pruebas

```bash
node --test
```

Las pruebas comprueban validación, duplicados, cambios de rol y estado, protección del administrador, bajas y restauraciones, filtros, paginación, límites y persistencia. GitHub Actions las ejecuta en cada actualización del repositorio.

## Tecnologías y estructura

| Archivo | Responsabilidad |
| --- | --- |
| `index.html` | Estructura semántica, formularios y diálogos nativos |
| `styles.css` | Diseño adaptable y foco de teclado visible |
| `src/users.js` | Reglas de negocio, consultas y formato de copias |
| `src/app.js` | Interacción con el DOM y almacenamiento local |
| `tests/users.test.js` | Pruebas con el módulo nativo `node:test` |
| `server.mjs` | Servidor de desarrollo sin dependencias externas |

HTML, CSS y JavaScript, sin frameworks ni servicios de terceros en ejecución. La lógica del dominio está separada de la interfaz para poder probarla.

## Decisiones de implementación

- La unicidad del correo se comprueba al crear, editar, restaurar una baja e importar una copia.
- La regla de administrador se evalúa sobre el conjunto resultante, no solo sobre el perfil editado.
- Deshacer restaura únicamente el perfil eliminado y conserva cambios intermedios. Si alguien ha reutilizado su correo, la restauración falla y no sobrescribe el otro perfil.
- Las copias se validan enteras antes de pedir confirmación y sustituir el estado actual.
- Los datos del usuario se insertan con `textContent`; los iconos SVG proceden de constantes internas.
- Los indicadores siempre resumen el directorio completo; los filtros solo modifican la lista.
- Se admiten hasta 500 perfiles y cien eventos de actividad. Esta actividad es editable por el propietario del navegador y **no es un registro de auditoría de seguridad**.
- Si falla el almacenamiento, los cambios siguen en memoria y se muestra un aviso para exportarlos.

## Aprendizaje y siguientes pasos

La primera versión se ha preparado con asistencia de IA para desarrollar código, documentación y pruebas. [Proceso de aprendizaje y puntos que revisar](docs/aprendizaje.md).

Una ampliación con uso real requeriría una API, una base de datos, autenticación, autorización en el servidor y un historial de auditoría protegido. Esas capacidades no se simulan como si ya existieran.

Otros proyectos del portfolio: [Mini Helpdesk](https://github.com/Nedrissa/mini-helpdesk), [Guías de soporte](https://github.com/Nedrissa/guias-soporte) y [Base de datos de soporte](https://github.com/Nedrissa/base-datos-soporte).

## Licencia

MIT · Libia María López Ballesta.

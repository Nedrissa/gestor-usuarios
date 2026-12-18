# Modelo de datos

## Perfil

| Campo | Tipo | Regla |
| --- | --- | --- |
| `id` | Texto | Identificador único con prefijo `USR-` |
| `name` | Texto | Obligatorio, de 1 a 80 caracteres tras recortar espacios |
| `email` | Texto | Obligatorio, hasta 160 caracteres; normalizado a minúsculas y único |
| `department` | Texto | Atención al cliente, Soporte técnico, Administración u Operaciones |
| `role` | Texto | administrador, gestor, agente o lector |
| `status` | Texto | activo o inactivo |
| `createdAt` | Fecha ISO UTC | Fecha de alta; se conserva al editar |
| `updatedAt` | Fecha ISO UTC | Última modificación; no anterior al alta |

La validación de correo comprueba un formato práctico para el formulario. No verifica la existencia del buzón ni pretende implementar toda la especificación de direcciones de correo.

## Actividad

Cada evento tiene `action` (alta, edicion, baja o restauracion), `detail` y `at` (fecha ISO UTC). Se conservan los últimos cien eventos; el panel muestra cinco. Son datos locales de demostración, no pruebas de autoría ni auditoría protegida.

## Copia JSON

```json
{
  "version": 1,
  "users": [
    {
      "id": "USR-1001",
      "name": "Alicia Moreno",
      "email": "alicia@example.invalid",
      "department": "Administración",
      "role": "administrador",
      "status": "activo",
      "createdAt": "2026-12-01T10:00:00.000Z",
      "updatedAt": "2026-12-01T10:00:00.000Z"
    }
  ],
  "activity": []
}
```

La importación rechaza versiones no compatibles, más de 500 perfiles, más de cien eventos, identificadores o correos repetidos, fechas incoherentes, roles o estados desconocidos y conjuntos sin un administrador activo. Los campos ajenos al modelo no se incorporan.

## Roles de la demo

Los cuatro roles permiten practicar clasificación y validación. No hay un usuario autenticado ni un mecanismo que limite qué puede hacer cada visitante: todos operan sobre su propia copia local de la demo.

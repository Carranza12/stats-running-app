# Conventional Commits - Guía de Nomenclatura

## 📋 ¿Qué son los Conventional Commits?

Los **Conventional Commits** son una especificación para escribir mensajes de commit estructurados y consistentes. Esta convención facilita:

- **Automatización**: Generación automática de changelogs
- **Versionado semántico**: Determinación automática de versiones
- **Navegación**: Búsqueda fácil de commits por tipo
- **Colaboración**: Mensajes claros para todo el equipo

## 🔧 Estructura Básica

```
type(scope opcional): descripción breve

cuerpo opcional (explicación detallada)

pie opcional (breaking changes, issues cerrados)
```

### 📝 Componentes:

- **`type`**: Tipo de cambio (requerido)
- **`scope`**: Ámbito del cambio (opcional, entre paréntesis)
- **`subject`**: Descripción breve (requerido, imperativo)
- **`body`**: Explicación detallada (opcional)
- **`footer`**: Información adicional (opcional)

## 🎯 Tipos de Commit

| Tipo | Descripción | Ejemplo |
|------|-------------|---------|
| `feat` | Nueva funcionalidad | `feat: add user authentication` |
| `fix` | Corrección de bug | `fix: resolve login validation error` |
| `docs` | Cambios en documentación | `docs: update API documentation` |
| `style` | Cambios de estilo (formato, indentación) | `style: format code with prettier` |
| `refactor` | Refactorización de código | `refactor: extract service layer` |
| `test` | Agregar o corregir tests | `test: add unit tests for auth service` |
| `chore` | Tareas de mantenimiento | `chore: update dependencies` |
| `perf` | Mejoras de rendimiento | `perf: optimize database queries` |
| `ci` | Cambios en CI/CD | `ci: add GitHub Actions workflow` |
| `build` | Cambios en sistema de build | `build: update webpack config` |

## ✅ Ejemplos Válidos

### Commits Simples
```bash
feat: add offline support for training data
fix: resolve memory leak in chart component
docs: update installation guide
style: format code with ESLint
refactor: extract validation logic to service
test: add integration tests for API endpoints
chore: update Node.js to version 20
```

### Commits con Scope
```bash
feat(auth): implement OAuth2 login flow
fix(ui): resolve responsive layout on mobile
refactor(stats): extract chart logic to separate service
test(api): add endpoint validation tests
```

### Commits Complejos
```bash
feat: implement training zones visualization

Add interactive doughnut chart showing heart rate zones distribution
using Chart.js with custom color scheme and responsive design.

- Support for 5 training zones
- Real-time data updates
- Mobile-friendly interface

Closes #123
```

### Breaking Changes
```bash
refactor!: remove deprecated API endpoints

BREAKING CHANGE: The following endpoints have been removed:
- GET /api/v1/users/deprecated
- POST /api/v1/training/legacy

Use the new endpoints under /api/v2/ instead.
```

## ❌ Ejemplos Inválidos

```bash
# ❌ Falta tipo
"fixed bug in login"

# ❌ Tipo en mayúsculas
"Fix: resolve authentication issue"

# ❌ Falta espacio después de :
"feat:add new feature"

# ❌ Tipo inválido
"update: modify user interface"

# ❌ Empieza con mayúscula
"feat: Add new functionality"

# ❌ Termina con punto
"fix: resolve issue."

# ❌ Línea demasiado larga
"feat: implement a very long feature that exceeds the maximum allowed length of 100 characters for the header line"
```

## 📏 Reglas de Formato

### Longitud de Líneas
- **Header** (type + scope + subject): ≤ 100 caracteres
- **Body**: ≤ 100 caracteres por línea
- **Footer**: Sin límite estricto

### Estilo de Escritura
- **Imperativo**: "add feature" no "added feature"
- **Minúsculas**: Todo en minúsculas excepto nombres propios
- **Sin punto final**: No terminar con punto
- **Descriptivo**: Ser específico sobre qué cambió

## 🔍 Scopes Opcionales

Los scopes ayudan a categorizar cambios por área:

```bash
# Componentes
feat(header): add navigation breadcrumbs
fix(button): resolve click handler bug

# Servicios
refactor(auth-service): extract validation logic
test(training-service): add mock data tests

# Configuración
chore(deps): update Angular to v20
ci(docker): add multi-stage build

# Funcionalidades
feat(offline): implement PWA caching
perf(charts): optimize rendering performance
```

## 🚨 Breaking Changes

Para cambios que rompen compatibilidad:

```bash
feat!: add new authentication API

BREAKING CHANGE: Authentication now requires API key
Old basic auth method has been deprecated
```

O en el footer:
```bash
refactor: simplify component API

BREAKING CHANGE: Component props have changed
- `oldProp` → `newProp`
- `deprecatedProp` removed
```

## 🛠️ Consejos para Buen Commits

### 1. Sé Específico
```bash
✅ feat: add password strength validation
❌ feat: improve security
```

### 2. Explica el Porqué
```bash
✅ feat: add request timeout to prevent hanging connections
❌ feat: add timeout
```

### 3. Usa el Cuerpo para Detalles
```bash
feat: implement user preferences system

Add local storage persistence for:
- Theme selection (light/dark)
- Language preference
- Notification settings

Includes migration from old cookie-based storage.
```

### 4. Referencia Issues
```bash
fix: resolve chart rendering on Safari

Closes #456
Related to #123
```

### 5. Mantén Consistencia
- Usa siempre el mismo scope para la misma área
- Sigue el mismo estilo en todo el proyecto
- Revisa commits anteriores para mantener consistencia

## 🤖 Automatización

Con conventional commits puedes automatizar:

- **Versionado**: `standard-version` o `semantic-release`
- **Changelogs**: Generación automática de CHANGELOG.md
- **Release notes**: Notas de versión estructuradas

## 📚 Recursos Adicionales

- [Conventional Commits Specification](https://conventionalcommits.org/)
- [Angular Commit Guidelines](https://github.com/angular/angular/blob/main/CONTRIBUTING.md#commit)
- [Commitlint Config Conventional](https://github.com/conventional-changelog/commitlint/tree/master/@commitlint/config-conventional)

---

¡Sigue estas nomenclaturas para mantener un historial de commits claro y profesional! 🎯
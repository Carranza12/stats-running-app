# Skeleton Components - Documentación

## 📦 Componentes Creados

Sistema de componentes skeleton reutilizables para estados de carga con animación shimmer.

### 1. **SkeletonComponent** (Base)
Componente base con diferentes variantes para crear efectos de carga personalizados.

#### Variantes:
- `text` - Para textos (altura 16px por defecto)
- `circle` - Para avatares circulares
- `card` - Para tarjetas (altura 128px)
- `chart` - Para gráficos (altura 256px)
- `button` - Para botones (altura 40px)

#### Uso:
```html
<app-skeleton 
  variant="text" 
  width="200px" 
  height="24px">
</app-skeleton>

<app-skeleton 
  variant="circle" 
  width="48px" 
  height="48px">
</app-skeleton>

<app-skeleton 
  variant="card">
</app-skeleton>
```

#### Props:
- `variant`: Tipo de skeleton ('text' | 'circle' | 'card' | 'chart' | 'button')
- `width`: Ancho del skeleton (default: '100%')
- `height`: Alto del skeleton (opcional, usa defaults según variante)
- `customStyles`: Estilos CSS personalizados (Record<string, string>)

---

### 2. **DashboardSkeletonComponent**
Skeleton específico para el dashboard con stats y header.

#### Características:
- Header con avatar (mobile)
- Grid de 3 cards de estadísticas
- Título y streak info
- Responsive mobile/desktop

#### Uso:
```html
@if (isLoadingData()) {
  <app-dashboard-skeleton></app-dashboard-skeleton>
}
```

---

### 3. **StatsSkeletonComponent**
Skeleton para la página de estadísticas con múltiples gráficos.

#### Características:
- 3 secciones de gráficos
- Títulos y descripciones
- Charts con altura 256px

#### Uso:
```html
@if (isLoadingData()) {
  <app-stats-skeleton></app-stats-skeleton>
}
```

---

### 4. **TrainingHistorySkeletonComponent**
Skeleton para el historial de entrenamientos con tarjetas agrupadas.

#### Características:
- 2 grupos de días con separadores
- 2 cards por grupo
- Grid de 3 stats por card
- Headers y badges

#### Uso:
```html
@if (isLoading()) {
  <app-training-history-skeleton></app-training-history-skeleton>
}
```

---

## 🎨 Animación Shimmer

Todos los skeletons usan una animación shimmer personalizada:

```css
@keyframes shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

.animate-pulse {
  animation: shimmer 2s infinite linear;
}
```

Gradiente: `from-gray-800 via-gray-700 to-gray-800`

---

## 📱 Implementación en Componentes

### Dashboard
```typescript
// dashboard.ts
isLoadingData = signal(true);

async loadProfile() {
  try {
    // ... carga de datos
  } finally {
    this.isLoadingData.set(false);
  }
}
```

```html
<!-- dashboard.html -->
@if (isLoadingData()) {
  <app-dashboard-skeleton></app-dashboard-skeleton>
}
@if (!isLoadingData()) {
  <!-- Contenido real -->
}
```

### Stats
```typescript
// stats.ts
isLoadingData = signal<boolean>(true);

this.trainingService.getWeeklyTrainings(...).subscribe(trainings => {
  // ... procesar datos
  this.isLoadingData.set(false);
});
```

```html
<!-- stats.html -->
@if (isLoadingData()) {
  <app-stats-skeleton></app-stats-skeleton>
}
@if (!isLoadingData()) {
  <!-- Gráficos -->
}
```

### Training History
```typescript
// training-history.ts
isLoading = signal(true);

async loadTrainings() {
  this.isLoading.set(true);
  // ... cargar entrenamientos
  this.isLoading.set(false);
}
```

```html
<!-- training-history.html -->
@if (isLoading()) {
  <app-training-history-skeleton></app-training-history-skeleton>
}
```

---

## 🚀 Mejores Prácticas

1. **Usar el skeleton correcto**: Cada página tiene su skeleton específico
2. **Mantener consistencia**: El skeleton debe replicar el layout real
3. **Tiempos de carga**: Los skeletons deben mostrarse inmediatamente
4. **Transición suave**: Usar signals para cambios reactivos
5. **Responsive**: Todos los skeletons son responsive

---

## 📂 Estructura de Archivos

```
src/app/shared/
├── skeleton/
│   ├── skeleton.component.ts
│   └── index.ts
├── dashboard-skeleton/
│   ├── dashboard-skeleton.component.ts
│   └── index.ts
├── stats-skeleton/
│   ├── stats-skeleton.component.ts
│   └── index.ts
└── training-history-skeleton/
    ├── training-history-skeleton.component.ts
    └── index.ts
```

---

## ✅ Ventajas

- ✨ **UX mejorada**: Usuarios ven contenido estructurado mientras carga
- 🎯 **Reutilizable**: SkeletonComponent base para nuevos casos
- 📱 **Responsive**: Funciona en mobile y desktop
- ⚡ **Performante**: Animación CSS pura, sin JavaScript
- 🎨 **Consistente**: Usa los colores del tema de la app
- 🔧 **Mantenible**: Componentes standalone e independientes

---

## 🔮 Futuros Skeletons

Para crear nuevos skeletons:

1. Usa `SkeletonComponent` como building block
2. Replica el layout exacto de tu página
3. Usa las mismas medidas y espaciados
4. Mantén la responsividad
5. Exporta desde `shared/index.ts`

Ejemplo:
```typescript
@Component({
  selector: 'app-profile-skeleton',
  imports: [SkeletonComponent],
  template: `
    <div class="space-y-4">
      <app-skeleton variant="circle" width="80px" height="80px"></app-skeleton>
      <app-skeleton variant="text" width="150px"></app-skeleton>
      <app-skeleton variant="text" width="200px"></app-skeleton>
    </div>
  `
})
export class ProfileSkeletonComponent {}
```

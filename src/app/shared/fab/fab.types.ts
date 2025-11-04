export interface FabAction {
  label: string;
  icon: string;
  action: () => void;
  color?: string;
  disabled?: boolean;
}

export interface FabConfig {
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  mainColor?: string;
  size?: 'sm' | 'md' | 'lg';
  actions: FabAction[];
}
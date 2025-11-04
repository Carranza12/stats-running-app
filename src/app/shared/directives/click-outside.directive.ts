import { Directive, ElementRef, EventEmitter, OnDestroy, OnInit, Output, Renderer2, inject } from '@angular/core';

@Directive({
  selector: '[appClickOutside]',
  standalone: true,
})
export class ClickOutsideDirective implements OnInit, OnDestroy {
  private readonly elementRef = inject(ElementRef);
  private readonly renderer = inject(Renderer2);

  @Output() appClickOutside = new EventEmitter<void>();

  private unsubscribe!: () => void;

  ngOnInit(): void {
    this.unsubscribe = this.renderer.listen('document', 'click', (event: Event) => {
      if (!this.elementRef.nativeElement.contains(event.target)) {
        this.appClickOutside.emit();
      }
    });
  }

  ngOnDestroy(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
  }
}
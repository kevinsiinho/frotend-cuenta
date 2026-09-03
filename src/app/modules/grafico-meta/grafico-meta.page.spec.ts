import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GraficoMetaPage } from './grafico-meta.page';

describe('GraficoMetaPage', () => {
  let component: GraficoMetaPage;
  let fixture: ComponentFixture<GraficoMetaPage>;

  beforeEach(async(() => {
    fixture = TestBed.createComponent(GraficoMetaPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

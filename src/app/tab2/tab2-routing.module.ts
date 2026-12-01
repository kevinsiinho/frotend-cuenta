import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Tab2Page } from './tab2.page';

const routes: Routes = [
  {
    path: '',
    component: Tab2Page,
  },
  {
    // Dentro de tabs → el footer de totales queda encima de la tab bar en celular
    path: 'tarjeta/:id',
    loadChildren: () =>
      import('../modules/tarjeta/tarjeta.module').then((m) => m.TarjetaPageModule),
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class Tab2PageRoutingModule {}

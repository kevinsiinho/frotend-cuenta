import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { GraficoMetaPage } from './grafico-meta.page';

const routes: Routes = [
  {
    path: '',
    component: GraficoMetaPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class GraficoMetaPageRoutingModule {}

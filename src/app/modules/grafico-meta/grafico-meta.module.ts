import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { GraficoMetaPageRoutingModule } from './grafico-meta-routing.module';

import { GraficoMetaPage } from './grafico-meta.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    GraficoMetaPageRoutingModule
  ],
  declarations: [GraficoMetaPage]
})
export class GraficoMetaPageModule {}

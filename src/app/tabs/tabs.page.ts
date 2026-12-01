import { Component } from '@angular/core';
import { ConfiguracionesService } from '../servicios/configuraciones/configuraciones.service';
import { addIcons } from 'ionicons';
import { addCircleOutline, walletOutline, personCircleOutline } from 'ionicons/icons';

addIcons({
  'add-circle-outline': addCircleOutline,
  'wallet-outline': walletOutline,
  'person-circle-outline': personCircleOutline,
});

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss'],
})
export class TabsPage {
  constructor(public configuracioneService: ConfiguracionesService) {}

  async onTabChange() {
    this.configuracioneService.UltimaVez();
  }
}

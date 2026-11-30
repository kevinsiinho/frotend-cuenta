import { Component, OnInit } from '@angular/core';
import { register } from 'swiper/element/bundle';
import { TemaService } from './servicios/tema/tema.service';

register();

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
})
export class AppComponent implements OnInit {
  constructor(private temaService: TemaService) {}

  async ngOnInit(): Promise<void> {
    await this.temaService.init();
  }
}

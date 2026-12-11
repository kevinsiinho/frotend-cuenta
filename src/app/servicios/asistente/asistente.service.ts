import { Injectable } from '@angular/core';
import { CapacitorHttp, HttpResponse } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { BolsillosService } from '../bolsillos/bolsillos.service';
import { DepositosService } from '../depositos/depositos.service';
import { ItemsService } from '../items/items.service';
import { environment } from 'src/environments/environment.prod';

export type AsistenteTipo = 'tarjeta' | 'bolsillo' | 'meta';

export interface AsistenteContexto {
  tipo: AsistenteTipo;
  item: any;
  bolsillos: any[];
  depositos: any[];
  bolsillo?: any;
}

@Injectable({
  providedIn: 'root',
})
export class AsistenteService {
  public url = environment.url;

  constructor(
    private itemsService: ItemsService,
    private bolsilloService: BolsillosService,
    private depositoService: DepositosService,
  ) {}

  /** Carga item + bolsillos + depósitos de una tarjeta completa. */
  async cargarContextoTarjeta(idItem: string): Promise<AsistenteContexto> {
    const [item, bolsillos, depositos] = await Promise.all([
      this.itemsService.GetItem(idItem),
      this.bolsilloService.allbolsillo(idItem),
      this.depositoService.alldepositos(idItem),
    ]);

    return {
      tipo: 'tarjeta',
      item: item || {},
      bolsillos: Array.isArray(bolsillos) ? bolsillos : [],
      depositos: Array.isArray(depositos) ? depositos : [],
    };
  }

  /** Carga un bolsillo concreto + su item + sus depósitos. */
  async cargarContextoBolsillo(idBolsillo: string): Promise<AsistenteContexto> {
    const bolsillo = await this.bolsilloService.GetItem(idBolsillo);
    const idItem = bolsillo?.idItem;
    if (!idItem) {
      return {
        tipo: 'bolsillo',
        item: {},
        bolsillo,
        bolsillos: bolsillo ? [bolsillo] : [],
        depositos: [],
      };
    }

    const [item, depositos] = await Promise.all([
      this.itemsService.GetItem(idItem),
      this.depositoService.alldepositosIDBolsillo(idBolsillo),
    ]);

    return {
      tipo: 'bolsillo',
      item: item || {},
      bolsillo,
      bolsillos: bolsillo ? [bolsillo] : [],
      depositos: Array.isArray(depositos) ? depositos : [],
    };
  }

  /** Pregunta al backend POST /asistente/analizar */
  async analizar(pregunta: string, contexto: Record<string, unknown>): Promise<string> {
    const { value } = await Preferences.get({ key: 'token' });
    const options = {
      url: `${this.url}/asistente/analizar`,
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + value,
      },
      data: { pregunta, contexto },
    };

    const response: HttpResponse = await CapacitorHttp.post(options);
    if (response.status >= 200 && response.status < 300) {
      const data = response.data;
      if (typeof data?.respuesta === 'string' && data.respuesta.trim()) {
        return data.respuesta.trim();
      }
      if (typeof data === 'string' && data.trim()) {
        return data.trim();
      }
    }

    const msg =
      response.data?.error?.message ||
      response.data?.message ||
      `No se pudo obtener respuesta del asistente (${response.status})`;
    throw new Error(msg);
  }
}

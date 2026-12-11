import { Injectable } from '@angular/core';
import { CapacitorHttp, HttpResponse } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { Bolsillo } from 'src/app/clases/Items/bolsillo';
import { environment } from 'src/environments/environment.prod';

@Injectable({
  providedIn: 'root'
})
export class BolsillosService {

  public bolsillo= new Bolsillo();
  public bolsillos:Bolsillo[]=[];

  public url = environment.url;

  constructor() { }

  /** Payload válido para API: valorMeta siempre number (nunca null). */
  private payloadBolsillo(bolsillo: Bolsillo): any {
    const data: any = { ...bolsillo };
    delete data.depositos;
    delete data.estadoMeta;
    data.EstadoMeta = bolsillo.EstadoMeta === true;
    if (data.EstadoMeta) {
      data.valorMeta = Number(bolsillo.valorMeta);
    } else {
      // El backend exige number; null provoca 422
      data.valorMeta = 0;
    }
    return data;
  }

  async Create(bolsillo:Bolsillo){

    const { value } = await Preferences.get({ key: 'token' });
    const data = this.payloadBolsillo(bolsillo);
    const options = {
      url: this.url+'/bolsillos',
      headers: { "Content-Type": "application/json",
      "Authorization": 'Bearer ' + value
      },
      data
      };
    const response: HttpResponse = await CapacitorHttp.post(options);
    return response
  };

  async allbolsillo(id:string){
      const { value } = await Preferences.get({ key: 'token' });
      const options = {
        url: this.url+'/bolsillos?filter=%7B%0A%20%20%0A%20%20%22where%22%3A%20%7B%0A%20%20%20%20%22idItem%22%3A%22'+id+'%22%0A%20%20%7D%0A%7D',
        headers: { "Content-Type": "application/json",
        "Authorization": 'Bearer ' + value
        },
      };

 const response: HttpResponse = await CapacitorHttp.get(options);
   return response.data;
}

  /** Últimos bolsillos creados (más recientes primero). */
  async recientes(limit = 5): Promise<Bolsillo[]> {
    const { value } = await Preferences.get({ key: 'token' });
    const filter = encodeURIComponent(JSON.stringify({
      order: ['creado DESC'],
      limit,
    }));
    const options = {
      url: `${this.url}/bolsillos?filter=${filter}`,
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + value,
      },
    };
    const response: HttpResponse = await CapacitorHttp.get(options);
    const data = Array.isArray(response.data) ? response.data : [];
    return data
      .map((raw: any) => {
        const b = new Bolsillo();
        b.setValues(raw);
        return b;
      })
      .sort((a, b) => new Date(b.creado || 0).getTime() - new Date(a.creado || 0).getTime())
      .slice(0, limit);
  }

  async GetItem(id:String){
    const { value } = await Preferences.get({ key: 'token' });
    const options = {
      url: this.url+'/bolsillos/'+id,
      headers: { "Content-Type": "application/json",
      "Authorization": 'Bearer ' + value
      }
    };

  const response: HttpResponse = await CapacitorHttp.get(options);

     return response.data
  }

  async Update(bolsillo:Bolsillo){
    const { value } = await Preferences.get({ key: 'token' });
    const bolsillo2 = this.payloadBolsillo(bolsillo);

    const options = {
      url: this.url+'/bolsillos/'+bolsillo.id,
      headers: { "Content-Type": "application/json",
      "Authorization": 'Bearer ' + value
      },
      data:bolsillo2
    };
  const response: HttpResponse = await CapacitorHttp.put(options);

        return response.status;
  }

  async Delete(id:String){
    const { value } = await Preferences.get({ key: 'token' });
    const options = {
      url: this.url+'/bolsillos/'+id,
      headers: { "Content-Type": "application/json",
      "Authorization": 'Bearer ' + value
      },
      };
    const response: HttpResponse = await CapacitorHttp.delete(options);
    return response.status
  };
}

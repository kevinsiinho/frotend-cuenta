import { Component, OnInit } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { User } from '../clases/user/user';
import { Router } from '@angular/router';
import { LoadingController } from '@ionic/angular';
import { UserService } from '../servicios/user/user.service';
import { TemaPreferencia, TemaService } from '../servicios/tema/tema.service';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss']
})
export class Tab3Page implements OnInit {

  public user= new User()
  public isLoading = true;
  public temaPreferencia: TemaPreferencia = 'system';

  public readonly opcionesTema: { value: TemaPreferencia; label: string; icon: string }[] = [
    { value: 'system', label: 'Sistema', icon: 'phone-portrait-outline' },
    { value: 'light', label: 'Claro', icon: 'sunny-outline' },
    { value: 'dark', label: 'Noche', icon: 'moon-outline' },
  ];

  constructor(
    public userService: UserService,
    public link:Router,
    private loadingController: LoadingController,
    private temaService: TemaService,
   ) {}


    public menu=[
      {name:"Modificar datos", icono:"log-in-outline", link:"/update-user", estado:true},
      {name:"Modificar Contraseña", icono:"key-outline", link:"/modificar-password", estado:true},
      {name:"Dispositivos", icono:"phone-portrait-outline", link:"/dispositivos", estado:true},
      {name:"Eliminar cuenta", icono:"close-circle-outline", link:"/delete-user", estado:true}

    ]

  async ngOnInit() {
    this.temaPreferencia = this.temaService.preferencia;

    const loading = await this.loadingController.create({
      message: 'Cargando...',
    });
    await loading.present();

        if(await this.userService.Verificar()){
            const { value } = await Preferences.get({ key: 'token' });
            if(value){
              this.userService.Quien(value).then((res)=>{
              this.userService.InfoUser(res.data).then((data)=>{
                this.user=data
                loading.dismiss();
                this.isLoading = false;
              })
              })
            }else{
              loading.dismiss();
              this.isLoading = false;
            }
          }
          loading.dismiss();
          this.isLoading = false;
    }

    async salir(){
      await Preferences.remove({ key: 'token' });
      await Preferences.remove({ key: 'ultimaActividad' });
      this.link.navigate(['/login'])
    }

  async cambiarTema(pref: TemaPreferencia): Promise<void> {
    this.temaPreferencia = pref;
    await this.temaService.setPreferencia(pref);
  }

}

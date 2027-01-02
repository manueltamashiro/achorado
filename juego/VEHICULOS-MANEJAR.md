# Manejar: carros y botes (`js/engine/coche.js`, `ACH.coche`)

Los modelos 3D son los de `VEHICULOS.md`; aquí está subirse, manejar, chocar, reparar y bajarse.

- En cada distrito (`SITE`) hay carros que andan (signo azul) y otros malogrados (signo rojo: dice qué material falta).
- **E** junto a uno: subir o reparar. **E** al volante: bajar (casi parado; no a toda velocidad).
- Primera y tercera persona: W acelera, S frena, A/D timón. Vistas de arriba y joystick: se apunta hacia donde se quiere ir. ESPACIO freno de mano, F claxon.
- Con peso: el timón entra de a pocos, el carro se sienta al acelerar y clava la nariz al frenar. Con ESPACIO en una curva derrapa (`v.va` = adónde va, `v.ang` = adónde mira, `v.slip` = la diferencia), chilla, echa humo y deja huellas de llanta 16 segundos.
- Chocar lo gasta; sin vida se malogra y hay que repararlo. Atropellar zombies también cuenta. El ruido del motor los llama.
- El carro cruza con uno de un distrito a otro.
- Los que circulan también se pueden tomar: `TRANSITO.md`.

| Vehículo | Se repara con |
|---|---|
| Mototaxi | 1 chatarra, 1 jebe |
| Tico | 2 chatarra, 1 jebe |
| Carro | 2 chatarra, 1 jebe, 1 gasolina |
| Combi | 3 chatarra, 2 jebe, 1 gasolina |
| Bote | 2 tablas |
| Lancha | 2 chatarra, 1 gasolina |

## El agua
En Barranco y en el galeón (Chorrillos), caminar contra el mar es **nadar**: se gasta el aliento. Los botes y lanchas solo andan en el agua; se sube nadando o desde la orilla, y E otra vez es tirarse o bajar.

Las persecuciones tienen lo suyo: `VIAEXPRESA.md` «A pie y al volante» y `CHORRILLOS.md` «Nadar y subirse».

`?coches=0` los quita. Prueba: `mundo-check.js --only=carros` y `--only=botes`.

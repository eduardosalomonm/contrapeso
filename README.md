# Contrapeso

![Contrapeso. Poleas, pulsos y luz. 50 niveles y 150 estrellas.](portafolio/tarjeta.png)

**[Jugar a Contrapeso](https://eduardosalomonm.github.io/contrapeso/)**

Un puzle de máquinas encadenadas. Gira una pieza, pon en marcha el montaje y sigue el efecto. Una canica puede activar un circuito. El resultado de ese circuito puede decidir qué emisor de luz se enciende.

| Bloque | Niveles | Qué haces |
| --- | ---: | --- |
| Taller | 10 | Encadenas canicas con poleas, vías y agujas. |
| Red de pulsos | 10 | Conectas pistas, inviertes bits y diriges paquetes a sus puertos. |
| Óptica | 10 | Orientas espejos y combinas haces para iluminar receptores. |
| Combinados | 20 | Preparas varias etapas cuyos mandos y salidas se afectan entre sí. |

Completar el montaje da una estrella. Otra premia el mínimo de ajustes y la tercera, acertar al primer intento sin pistas. En los combinados, **Probar al instante** verifica la máquina entera. Si hay un fallo, puedes consultar el rastro de cada etapa.

## Jugar en local

Abre `index.html` en un navegador. El juego usa HTML, CSS, JavaScript, Canvas y Web Audio. El progreso se guarda en ese navegador. Se puede jugar con ratón, tacto o teclado. Usa Tab para ir de una pieza a otra y Enter para girarla.

## Pruebas

```sh
npm ci --prefix tests
npm run browsers --prefix tests
npm test --prefix tests
```

La suite comprueba las soluciones de los 50 niveles, el comportamiento ante fallos y la equivalencia entre animación y prueba instantánea en Chromium, Firefox y WebKit.

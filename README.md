# Comando Nigeria TCG

App de sobres y cartas con las fotos del grupo. Es una web que se instala en el móvil; se entra solo con invitación.

## Qué hay aquí

- `docs/`: la app (HTML, CSS y JavaScript, sin compilación). Es la carpeta que publica GitHub Pages.
- `supabase/migrations/`: tablas, permisos y sorteo.
- `supabase/functions/acceso/`: registro con invitación, contraseñas nuevas y bajas.
- `supabase/functions/avisos/`: avisos en el móvil. Los secretos se generan y guardan en la base de datos.

**No subas fotos a este repositorio, porque es público.** Las fotos y el diseño del sobre van en el almacenamiento privado de Supabase, y se suben desde el panel de la app.

## Publicar

Settings → Pages → *Deploy from a branch* → `main` y carpeta `/docs`. Después, cada cambio en `main` se publica solo.

## Reglas del juego

- 1 sobre general gratis cada 5 horas, con 3 cartas de cualquier colección. No se acumula.
- «El Comando» es la colección propia del sobre general: sus cartas solo salen ahí y no rota.
- Los sobres de colección llevan 5 cartas, todas de la suya. Hay uno disponible cada vez y va rotando (3 días por defecto). Se consiguen con coronas, por la racha de 7 días, por fotos aceptadas, por completar una colección, con códigos o regalos.
- Un evento es una colección con fechas: su sobre solo existe entre ellas y sus cartas no salen en el general.
- Juego del día: rota entre seis, da hasta 40 de polvo diarios y tiene ranking. Quien acaba primero gana 50 si jugaron al menos dos. Las partidas empiezan y acaban en el servidor, que descarta puntuaciones imposibles.
- Dos monedas: el polvo sale de los juegos y las repetidas, y compra generales (80) o fabrica cartas; las coronas salen de la recompensa diaria y las tres misiones, y compran sobres de colección (60). Máximo 5 de cada al día.
- Por carta: común 59,65 %, poco común 25 %, rara 10 %, épica 4 %, legendaria 1 %, mítica 0,3 %, secreta 0,05 %.
- Tras 80 sobres seguidos sin legendaria o mejor, el siguiente lleva una.
- Las repetidas se guardan. Se pueden cambiar con otra persona (de 1 a 3 cartas por lado) o convertir en polvo para fabricar las que faltan (menos las secretas).
- El administrador puede poner un efecto especial a cualquier carta: holográfica, en llamas, congelada, galaxia, baño de oro o glitch.

Las probabilidades, el valor en polvo y el coste de fabricar están en la tabla `rarities` de Supabase.

## Probar en local

    cd docs && python3 -m http.server 8000

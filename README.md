# Comando Nigeria TCG

App de sobres y cartas con las fotos del grupo. Es una web que se instala en el móvil; se entra solo con invitación.

## Qué hay aquí

- `docs/`: la app (HTML, CSS y JavaScript, sin compilación). Es la carpeta que publica GitHub Pages.
- `supabase/migrations/`: tablas, permisos y sorteo.
- `supabase/functions/acceso/`: registro con invitación, contraseñas nuevas y bajas.

**No subas fotos a este repositorio, porque es público.** Las fotos y el diseño del sobre van en el almacenamiento privado de Supabase, y se suben desde el panel de la app.

## Publicar

Settings → Pages → *Deploy from a branch* → `main` y carpeta `/docs`. Después, cada cambio en `main` se publica solo.

## Reglas del juego

- 1 sobre general gratis al día con 5 cartas de cualquier colección. Cambia a medianoche (hora de Madrid) y no se acumula.
- Los sobres temáticos solo llevan cartas de su colección y se abren con sobres extra (códigos o regalos del administrador).
- Por carta: común 59,65 %, poco común 25 %, rara 10 %, épica 4 %, legendaria 1 %, mítica 0,3 %, secreta 0,05 %.
- Tras 30 sobres seguidos sin legendaria o mejor, el siguiente lleva una.
- Las repetidas se guardan. Se pueden cambiar con otra persona (de 1 a 3 cartas por lado) o convertir en polvo para fabricar las que faltan (menos las secretas).
- El administrador puede poner un efecto especial a cualquier carta: holográfica, en llamas, congelada, galaxia, baño de oro o glitch.

Las probabilidades, el valor en polvo y el coste de fabricar están en la tabla `rarities` de Supabase.

## Probar en local

    cd docs && python3 -m http.server 8000

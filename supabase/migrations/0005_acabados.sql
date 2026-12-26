-- Más acabados para las cartas especiales
alter table public.cards drop constraint cards_effect_check, add constraint cards_effect_check
  check (effect in ('holo', 'cosmos', 'prisma', 'arcoiris', 'diamante', 'inversa', 'rayo', 'fuego', 'hielo', 'galaxia', 'oro', 'glitch'));

-- Solo el administrador retira fotos (desde el panel)
revoke execute on function public.withdraw_card(uuid) from authenticated;

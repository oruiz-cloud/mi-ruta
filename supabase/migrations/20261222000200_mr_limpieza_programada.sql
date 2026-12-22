-- Borra cada hora los reportes vencidos (contienen ubicación) y los límites viejos.
create extension if not exists pg_cron;
select cron.schedule('mr_limpiar', '0 * * * *', $$select public.mr_limpiar()$$);

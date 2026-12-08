-- A drag spanning several siblings uses the existing authorized, versioned
-- adjacent moves in a single transaction. A stale sibling rolls back the drop.
create function public.reorder_library_group(production uuid, ids uuid[], versions bigint[])
returns void language plpgsql security invoker set search_path='' as $$
declare moved_version bigint := versions[1]; result jsonb; i integer;
begin
 if cardinality(ids) is null or cardinality(ids)<2 or cardinality(ids) is distinct from cardinality(versions)
    or array_position(ids,null) is not null or array_position(versions,null) is not null
    or cardinality(ids)<>(select count(distinct id) from unnest(ids) id) then
  raise sqlstate 'PT400' using message='Invalid library move';
 end if;
 for i in 2..cardinality(ids) loop
  if production is null then
   result := public.move_production_hub(ids[1],ids[i],moved_version,versions[i]);
  else
   result := public.move_library_phase(production,ids[1],ids[i],moved_version,versions[i]);
  end if;
  select (item->>'version')::bigint into strict moved_version
   from jsonb_array_elements(result) item where (item->>'id')::uuid=ids[1];
 end loop;
end;$$;
revoke all on function public.reorder_library_group(uuid,uuid[],bigint[]) from public,anon,service_role;
grant execute on function public.reorder_library_group(uuid,uuid[],bigint[]) to authenticated;
notify pgrst,'reload schema';

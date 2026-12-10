/** Keep invalid drafts intact; never strip signs or decimal points into a new duration. */
export function parseReservationMinutes(input: string): {ok:true;value:number|null}|{ok:false} {
  const raw = input.trim();
  if (raw === "") return {ok:true,value:null};
  if (!/^[0-9]+$/.test(raw)) return {ok:false};
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 && value <= 2_147_483_647 ? {ok:true,value} : {ok:false};
}


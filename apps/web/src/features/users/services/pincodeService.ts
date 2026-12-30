interface PostalResponse {
  Status?: string;
  PostOffice?: Array<{ Name?: string; Block?: string; District?: string; State?: string }> | null;
}

export interface PincodePlace {
  city: string;
  state: string;
}

/**
 * City and state for an Indian pincode, or null when it does not exist. Same public service and same field choice as
 * HRMS > Add employee. Plain fetch on purpose: lib/http would send our login token to an outside service.
 */
export async function lookupPincode(pincode: string): Promise<PincodePlace | null> {
  const res = await fetch(`https://api.postalpincode.in/pincode/${encodeURIComponent(pincode)}`, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Pincode service answered ${res.status}`);
  const body = (await res.json()) as PostalResponse[] | null;
  const office = body?.[0]?.Status === 'Success' ? body[0].PostOffice?.[0] : undefined;
  if (!office) return null;
  return { city: office.District || office.Block || office.Name || '', state: office.State || '' };
}

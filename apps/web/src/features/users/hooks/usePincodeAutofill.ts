import { useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { NewEmployee } from '../schemas';
import { lookupPincode } from '../services/pincodeService';

const HINTS = {
  idle: 'City and state fill in automatically.',
  loading: 'Finding city and state…',
  notFound: 'No place found for this pincode. Check it, or type the city and state.',
  failed: 'Could not look up this pincode. Type the city and state.',
};

/** Fills city and state once six digits are typed. Both stay editable, and a failed lookup never blocks saving. */
export function usePincodeAutofill({ getValues, setValue }: UseFormReturn<NewEmployee>) {
  const [status, setStatus] = useState<keyof typeof HINTS>('idle');

  const onPincodeChange = async () => {
    const pincode = getValues('pincode').trim();
    if (!/^[0-9]{6}$/.test(pincode)) return setStatus('idle');
    // The pincode may be edited again while a lookup is running: ignore the older answer.
    const isCurrent = () => getValues('pincode').trim() === pincode;
    setStatus('loading');
    try {
      const place = await lookupPincode(pincode);
      if (!isCurrent()) return;
      if (place?.city) setValue('city', place.city, { shouldDirty: true, shouldValidate: true });
      if (place?.state) setValue('state', place.state, { shouldDirty: true, shouldValidate: true });
      setStatus(place ? 'idle' : 'notFound');
    } catch {
      if (isCurrent()) setStatus('failed');
    }
  };

  return { onPincodeChange, hint: HINTS[status] };
}

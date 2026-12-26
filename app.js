
import { createClient } from
"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL =
"https://hnziakrklhqargzcrvuy.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
"sb_publishable_3AGatf3ldXM54WBaQAHVRw_x40nyNoQ";

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);


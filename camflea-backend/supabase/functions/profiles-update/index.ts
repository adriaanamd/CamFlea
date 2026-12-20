import { ApiError, getAuthContext, requireUser, unwrap } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { LISTING_BUCKET, optStr, str } from "../_shared/validation.ts";

Deno.serve(createEndpoint(["POST"], "profiles-update", async req => {
  const ctx = await getAuthContext(req);
  const user = requireUser(ctx);
  const body = Object.fromEntries(await req.formData());
  const fields = {
    first_name: str(body,"first_name",80),
    last_name: str(body,"last_name",80),
    program: optStr(body,"program",160),
    school: optStr(body,"school",160),
    year_level: optStr(body,"year_level",80),
    bio: optStr(body,"bio",1000),
  };
  const photo = body["photo"];
  const bucket = ctx.db.storage.from(LISTING_BUCKET);
  let path: string | undefined;
  if (photo instanceof File && photo.size) {
    if (photo.size > 5242880 || !["image/jpeg","image/png","image/webp"].includes(photo.type)) {
      throw new ApiError("Choose a JPEG, PNG or WebP photo up to 5 MB.");
    }
    path = user.id + "/avatar/" + crypto.randomUUID() + "." + photo.type.slice(6);
    unwrap(await bucket.upload(path,photo,{contentType:photo.type}));
  }
  const result = await ctx.db.from("student_profiles")
    .update({...fields,...(path ? {profile_image:path} : {})})
    .eq("user_id",user.id).select("user_id").single();
  if (result.error && path) await bucket.remove([path]);
  unwrap(result);
  return {ok:true};
}));

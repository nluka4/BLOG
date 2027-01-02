-- Images can now live outside the uploads folder, so remember each one's full address.
-- Empty for images uploaded before this: those are at /uploads/<filename>.
ALTER TABLE media ADD COLUMN url TEXT;

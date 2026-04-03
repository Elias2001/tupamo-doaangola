-- Allow users to insert their own organization membership request
CREATE POLICY "Users can request org membership"
ON public.organization_members
FOR INSERT
WITH CHECK (auth.uid() = user_id);
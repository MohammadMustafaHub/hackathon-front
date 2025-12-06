<script lang="ts">
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
    import apiclient from '$lib/data/apiclient';
	import { goto } from '$app/navigation';
	
	let email = '';
	let password = '';
	let isLoading = false;
	let rememberMe = false;
	let errorMessage = '';

	async function handleSubmit() {
		if (!email || !password) {
			alert('Please fill in all fields');
			return;
		}

		isLoading = true;
		errorMessage = '';
		try {
            
			// Add your login logic here
			console.log('Logging in user:', { email, password, rememberMe });
			// Simulate API call
            var res = await apiclient.post('/auth/login', { email, password });

            localStorage.setItem('access_token', res.data.accessToken);

			goto('/dashboard');
            
		} catch (error: any) {
			console.error('Login error:', error);
			if (error.response?.data?.propertyName === 'Account') {
				errorMessage = 'Your account is locked. Please try again later.';
			} else {
				errorMessage = 'Invalid credentials. Please check your email and password.';
			}
		} finally {
			isLoading = false;
		}
	}
</script>

<div class="flex flex-col space-y-6">
	<div class="text-center">
		<h1 class="text-3xl font-bold text-gray-900">Welcome Back</h1>
		<p class="mt-2 text-sm text-gray-600">Sign in to your account</p>
	</div>

	<Card class="w-full">
		<CardHeader class="space-y-1">
			<CardTitle class="text-2xl font-semibold text-center">Sign In</CardTitle>
			<CardDescription class="text-center">
				Enter your email and password to access your account
			</CardDescription>
		</CardHeader>
		<CardContent>
			{#if errorMessage}
				<div class="mb-4 p-3 rounded-md bg-red-50 border border-red-200 text-red-600 text-sm">
					{errorMessage}
				</div>
			{/if}
			<form on:submit|preventDefault={handleSubmit} class="space-y-4">
				<div class="space-y-2">
					<Label for="email">Email</Label>
					<Input
						id="email"
						type="email"
						placeholder="Enter your email"
						bind:value={email}
						required
						class="w-full"
					/>
				</div>
				<div class="space-y-2">
					<Label for="password">Password</Label>
					<Input
						id="password"
						type="password"
						placeholder="Enter your password"
						bind:value={password}
						required
						class="w-full"
					/>
				</div>
				<div class="flex items-center justify-between">
					<label class="flex items-center space-x-2 text-sm">
						<input type="checkbox" bind:checked={rememberMe} class="rounded border-gray-300" />
						<span class="text-gray-600">Remember me</span>
					</label>
					<!-- <a href="#" class="text-sm font-medium text-blue-600 hover:text-blue-500">
						Forgot password?
					</a> -->
				</div>
				<Button
					type="submit"
					class="w-full"
					disabled={isLoading || !email || !password}
				>
					{isLoading ? 'Signing In...' : 'Sign In'}
				</Button>
			</form>
			<div class="mt-6 text-center">
				<p class="text-sm text-gray-600">
					Don't have an account?
					<a href="/auth/register" class="font-medium text-blue-600 hover:text-blue-500">
						Create one
					</a>
				</p>
			</div>
		</CardContent>
	</Card>
</div>
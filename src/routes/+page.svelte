<script lang="ts">
	import { Button } from "$lib/components/ui/button";
	import * as Card from "$lib/components/ui/card";
	import { Badge } from "$lib/components/ui/badge";
	import { Separator } from "$lib/components/ui/separator";
	import { goto } from "$app/navigation";

	const features = [
		{
			icon: "⚡",
			title: "Lightning Fast",
			description: "Extract text from images in seconds with our optimized AI model"
		},
		{
			icon: "🎯",
			title: "High Accuracy",
			description: "Industry-leading accuracy for printed and handwritten text recognition"
		},
		{
			icon: "🌍",
			title: "Multi-Language",
			description: "Support for 100+ languages including Arabic, Chinese, and more"
		},
		{
			icon: "🔒",
			title: "Secure & Private",
			description: "Your documents are processed securely and never stored"
		},
		{
			icon: "📄",
			title: "Multiple Formats",
			description: "Support for JPG, PNG, PDF, TIFF and more image formats"
		},
		{
			icon: "🔌",
			title: "Easy Integration",
			description: "Simple REST API to integrate OCR into your applications"
		}
	];


</script>

<div class="min-h-screen bg-gray-50">
	<!-- Hero Section -->
	<section class="py-20 px-4 sm:px-6 lg:px-8">
		<div class="max-w-6xl mx-auto text-center">
			<Badge variant="secondary" class="mb-4">🚀 Powered by Advanced AI</Badge>
			<h1 class="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-gray-900 tracking-tight mb-6">
				Extract Text from Images
				<span class="text-primary block">With Precision</span>
			</h1>
			<p class="text-xl text-gray-600 max-w-2xl mx-auto mb-8">
				Transform your images into editable text instantly. Our OCR technology delivers 
				exceptional accuracy for documents, receipts, handwriting, and more.
			</p>
			<div class="flex flex-col sm:flex-row gap-4 justify-center">
				<Button size="lg" class="text-lg px-8" onclick={() => goto('/auth/register')}>
					Try It Free
				</Button>
			</div>
		</div>
	</section>

	<Separator class="max-w-4xl mx-auto" />

	<!-- Features Section -->
	<section class="py-20 px-4 sm:px-6 lg:px-8">
		<div class="max-w-6xl mx-auto">
			<div class="text-center mb-16">
				<h2 class="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
					Why Choose Our OCR Service?
				</h2>
				<p class="text-lg text-gray-600 max-w-2xl mx-auto">
					Built with cutting-edge machine learning technology to deliver the best text extraction experience.
				</p>
			</div>
			<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
				{#each features as feature}
					<Card.Root class="hover:shadow-lg transition-shadow duration-300">
						<Card.Header>
							<div class="text-4xl mb-2">{feature.icon}</div>
							<Card.Title class="text-xl">{feature.title}</Card.Title>
						</Card.Header>
						<Card.Content>
							<Card.Description class="text-base">{feature.description}</Card.Description>
						</Card.Content>
					</Card.Root>
				{/each}
			</div>
		</div>
	</section>

	<!-- How It Works Section -->
	<section class="py-20 px-4 sm:px-6 lg:px-8 bg-white">
		<div class="max-w-6xl mx-auto">
			<div class="text-center mb-16">
				<h2 class="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
					How It Works
				</h2>
				<p class="text-lg text-gray-600 max-w-2xl mx-auto">
					Get started in three simple steps
				</p>
			</div>
			<div class="grid grid-cols-1 md:grid-cols-3 gap-8">
				<div class="text-center">
					<div class="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
						<span class="text-2xl font-bold text-primary">1</span>
					</div>
					<h3 class="text-xl font-semibold text-gray-900 mb-2">Upload Image</h3>
					<p class="text-gray-600">Drag and drop your image or paste from clipboard</p>
				</div>
				<div class="text-center">
					<div class="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
						<span class="text-2xl font-bold text-primary">2</span>
					</div>
					<h3 class="text-xl font-semibold text-gray-900 mb-2">AI Processing</h3>
					<p class="text-gray-600">Our OCR model analyzes and extracts text automatically</p>
				</div>
				<div class="text-center">
					<div class="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
						<span class="text-2xl font-bold text-primary">3</span>
					</div>
					<h3 class="text-xl font-semibold text-gray-900 mb-2">Get Results</h3>
					<p class="text-gray-600">Copy, download, or export your extracted text</p>
				</div>
			</div>
		</div>
	</section>

	<!-- CTA Section -->
	<section class="py-20 px-4 sm:px-6 lg:px-8 bg-primary">
		<div class="max-w-4xl mx-auto text-center">
			<h2 class="text-3xl sm:text-4xl font-bold text-white mb-4">
				Ready to Extract Text from Your Images?
			</h2>
			<p class="text-xl text-primary-foreground/80 mb-8">
				Join thousands of users who trust our OCR service for their text extraction needs.
			</p>
			<div class="flex flex-col sm:flex-row gap-4 justify-center">
				<Button size="lg" variant="secondary" class="text-lg px-8">
					Start Free Trial
				</Button>
				<Button size="lg" variant="outline" class="text-lg px-8 bg-transparent text-white border-white hover:bg-white/10">
					Contact Sales
				</Button>
			</div>
		</div>
	</section>

	<!-- Footer -->
	<footer class="py-8 px-4 sm:px-6 lg:px-8 bg-gray-900">
		<div class="max-w-6xl mx-auto text-center text-gray-400">
			<p>© 2025 OCR Service. All rights reserved.</p>
		</div>
	</footer>
</div>

<style>
	:global(body) {
		margin: 0;
		padding: 0;
	}
</style>
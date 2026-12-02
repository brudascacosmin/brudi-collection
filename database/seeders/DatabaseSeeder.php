<?php

namespace Database\Seeders;

use App\Models\Product;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $catalog = [
            ['core-t-shirt', 'Core T-shirt', 't-shirts', 'White', 3900, 'A relaxed cotton T-shirt with a ribbed crew neck.', ['S', 'M', 'L', 'XL']],
            ['fluid-blouse', 'Fluid Blouse', 'blouses', 'Ivory', 6900, 'An ivory blouse with a soft drape, pointed collar, and button cuffs.', ['XS', 'S', 'M', 'L']],
            ['tailored-trousers', 'Tailored Trousers', 'trousers', 'Charcoal', 8900, 'Straight-leg trousers with a tailored waist and front pleats.', ['28', '30', '32', '34']],
            ['classic-hoodie', 'Classic Hoodie', 'hoodies', 'Midnight', 7900, 'A relaxed pullover hoodie with a roomy front pocket.', ['S', 'M', 'L', 'XL']],
        ];

        foreach ($catalog as [$slug, $name, $category, $color, $price, $description, $sizes]) {
            $product = Product::query()->firstOrCreate(compact('slug'), compact('name', 'category', 'color', 'price', 'description'));

            foreach ($sizes as $index => $size) {
                $product->variants()->firstOrCreate(['size' => $size], ['stock' => 12 - $index * 2]);
            }
        }
    }
}

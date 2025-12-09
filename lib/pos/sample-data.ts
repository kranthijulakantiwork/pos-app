// Sample product data for the POS system
import type { Product } from "./types"

export const categories = ["Burgers", "Tacos", "Sides", "Drinks", "Desserts"]

export const sampleProducts: Product[] = [
  // Burgers
  {
    id: "burger-1",
    name: "Classic Burger",
    description: "Beef patty with lettuce, tomato, onion, and special sauce",
    price: 9.99,
    category: "Burgers",
    inStock: true,
    stockQuantity: 50,
    modifiers: [
      {
        id: "size-mod",
        name: "Size",
        required: true,
        multiSelect: false,
        options: [
          { id: "size-reg", name: "Regular", priceAdjustment: 0 },
          { id: "size-lg", name: "Large (+$2)", priceAdjustment: 2 },
        ],
      },
      {
        id: "extras-mod",
        name: "Extras",
        required: false,
        multiSelect: true,
        options: [
          { id: "extra-cheese", name: "Extra Cheese", priceAdjustment: 1.5 },
          { id: "extra-bacon", name: "Bacon", priceAdjustment: 2 },
          { id: "extra-egg", name: "Fried Egg", priceAdjustment: 1.5 },
        ],
      },
    ],
  },
  {
    id: "burger-2",
    name: "Cheese Burger",
    description: "Classic with melted American cheese",
    price: 10.99,
    category: "Burgers",
    inStock: true,
    stockQuantity: 45,
    modifiers: [
      {
        id: "size-mod",
        name: "Size",
        required: true,
        multiSelect: false,
        options: [
          { id: "size-reg", name: "Regular", priceAdjustment: 0 },
          { id: "size-lg", name: "Large (+$2)", priceAdjustment: 2 },
        ],
      },
    ],
  },
  {
    id: "burger-3",
    name: "BBQ Bacon Burger",
    description: "Topped with crispy bacon and tangy BBQ sauce",
    price: 12.99,
    category: "Burgers",
    inStock: true,
    stockQuantity: 30,
  },

  // Tacos
  {
    id: "taco-1",
    name: "Street Tacos",
    description: "Three soft corn tortillas with your choice of protein",
    price: 8.99,
    category: "Tacos",
    inStock: true,
    stockQuantity: 60,
    modifiers: [
      {
        id: "protein-mod",
        name: "Protein",
        required: true,
        multiSelect: false,
        options: [
          { id: "prot-chicken", name: "Chicken", priceAdjustment: 0 },
          { id: "prot-beef", name: "Beef", priceAdjustment: 1 },
          { id: "prot-carnitas", name: "Carnitas", priceAdjustment: 1.5 },
          { id: "prot-fish", name: "Fish (+$2)", priceAdjustment: 2 },
        ],
      },
      {
        id: "salsa-mod",
        name: "Salsa",
        required: false,
        multiSelect: true,
        options: [
          { id: "salsa-verde", name: "Salsa Verde", priceAdjustment: 0 },
          { id: "salsa-roja", name: "Salsa Roja", priceAdjustment: 0 },
          { id: "salsa-habanero", name: "Habanero (Hot!)", priceAdjustment: 0 },
        ],
      },
    ],
  },
  {
    id: "taco-2",
    name: "Birria Tacos",
    description: "Three crispy tacos with consommé for dipping",
    price: 11.99,
    category: "Tacos",
    inStock: true,
    stockQuantity: 25,
  },

  // Sides
  {
    id: "side-1",
    name: "French Fries",
    description: "Crispy golden fries with seasoning",
    price: 4.99,
    category: "Sides",
    inStock: true,
    stockQuantity: 100,
    modifiers: [
      {
        id: "fry-size",
        name: "Size",
        required: true,
        multiSelect: false,
        options: [
          { id: "fry-sm", name: "Small", priceAdjustment: 0 },
          { id: "fry-lg", name: "Large (+$2)", priceAdjustment: 2 },
        ],
      },
    ],
  },
  {
    id: "side-2",
    name: "Onion Rings",
    description: "Beer-battered crispy onion rings",
    price: 5.99,
    category: "Sides",
    inStock: true,
    stockQuantity: 40,
  },
  {
    id: "side-3",
    name: "Loaded Nachos",
    description: "Tortilla chips with cheese, jalapeños, and toppings",
    price: 7.99,
    category: "Sides",
    inStock: true,
    stockQuantity: 35,
  },
  {
    id: "side-4",
    name: "Coleslaw",
    description: "Creamy homestyle coleslaw",
    price: 3.49,
    category: "Sides",
    inStock: true,
    stockQuantity: 50,
  },

  // Drinks
  {
    id: "drink-1",
    name: "Soda",
    description: "Your choice of fountain drink",
    price: 2.49,
    category: "Drinks",
    inStock: true,
    stockQuantity: 200,
    modifiers: [
      {
        id: "soda-type",
        name: "Type",
        required: true,
        multiSelect: false,
        options: [
          { id: "soda-cola", name: "Cola", priceAdjustment: 0 },
          { id: "soda-sprite", name: "Lemon-Lime", priceAdjustment: 0 },
          { id: "soda-orange", name: "Orange", priceAdjustment: 0 },
          { id: "soda-root", name: "Root Beer", priceAdjustment: 0 },
        ],
      },
      {
        id: "drink-size",
        name: "Size",
        required: true,
        multiSelect: false,
        options: [
          { id: "drink-sm", name: "Small", priceAdjustment: 0 },
          { id: "drink-md", name: "Medium (+$0.50)", priceAdjustment: 0.5 },
          { id: "drink-lg", name: "Large (+$1)", priceAdjustment: 1 },
        ],
      },
    ],
  },
  {
    id: "drink-2",
    name: "Fresh Lemonade",
    description: "Freshly squeezed lemonade",
    price: 3.99,
    category: "Drinks",
    inStock: true,
    stockQuantity: 80,
  },
  {
    id: "drink-3",
    name: "Iced Tea",
    description: "Fresh brewed sweetened or unsweetened",
    price: 2.99,
    category: "Drinks",
    inStock: true,
    stockQuantity: 100,
  },
  {
    id: "drink-4",
    name: "Agua Fresca",
    description: "Traditional Mexican fruit water",
    price: 3.49,
    category: "Drinks",
    inStock: true,
    stockQuantity: 60,
    modifiers: [
      {
        id: "agua-flavor",
        name: "Flavor",
        required: true,
        multiSelect: false,
        options: [
          { id: "agua-horchata", name: "Horchata", priceAdjustment: 0 },
          { id: "agua-jamaica", name: "Jamaica", priceAdjustment: 0 },
          { id: "agua-tamarindo", name: "Tamarindo", priceAdjustment: 0 },
        ],
      },
    ],
  },

  // Desserts
  {
    id: "dessert-1",
    name: "Churros",
    description: "Crispy cinnamon sugar churros with chocolate sauce",
    price: 5.99,
    category: "Desserts",
    inStock: true,
    stockQuantity: 30,
  },
  {
    id: "dessert-2",
    name: "Ice Cream Sandwich",
    description: "Vanilla ice cream between fresh cookies",
    price: 4.99,
    category: "Desserts",
    inStock: true,
    stockQuantity: 25,
  },
]

export const products = sampleProducts

import { AuthError, NotFoundError, ValidationError } from "@packages/error-handler";
import { imagekit } from "@packages/libs/imagekit";
import prisma from "@packages/libs/prisma";
import { Prisma } from "@prisma/client";
import { Request, Response, NextFunction } from "express";

// get product categories
export const getCategories = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const config = await prisma.site_config.findFirst();

    if (!config) {
      return res.status(404).json({ message: "Categories not found" });
    }

    return res.status(200).json({
      categories: config.categories,
      subCategories: config.subCategories,
    });
  } catch (error) {
    return next(error);
  }
};

// Create discount codes
export const createDiscountCodes = async (
  req: any,
  res: Response,
  next: NextFunction
) => {
  try {
    const {
      public_name,
      discountType,
      discountValue,
      discountCode
    } = req.body;

    const isDiscountCodeExist = await prisma.discount_codes.findUnique({
      where: {
        discountCode,
      },
    });

    if (isDiscountCodeExist) {
      throw new ValidationError(
        "Discount code already available, please use a different code!"
      );
    }

    const discount_code = await prisma.discount_codes.create({
      data: {
        public_name,
        discountType,
        discountValue: parseFloat(discountValue),
        discountCode,
        sellerId: req.seller.id,
      },
    });

    res.status(201).json({
      success: true,
      data: discount_code,
    });
  } catch (error) {
    next(error);
  }
};

export const getDiscountCodes = async (
  req: any,
  res: Response,
  next: NextFunction
) => {
  try {
    const discount_codes = await prisma.discount_codes.findMany({
      where: {
        sellerId: req.seller.id,
      },
    });

    res.status(200).json({
      success: true,
      discount_codes,
    });
  } catch (error) {
    return next(error);
  }
};

// Delete discount code
export const deleteDiscountCode = async (
  req: any,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const sellerId = req.seller?.id;

    const discountCode = await prisma.discount_codes.findUnique({
      where: { id },
      select: { id: true, sellerId: true },
    });

    if (!discountCode) {
      return next(new NotFoundError("Discount code not found!"));
    }

    if (discountCode.sellerId !== sellerId) {
      return next(new ValidationError("Unauthorized access!"));
    }

    await prisma.discount_codes.delete({
      where: { id },
    });

    return res.status(200).json({ message: "Discount code successfully deleted" });
  } catch (error) {
    next(error);
  }
};

// upload product image
export const uploadProductImage = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { fileName } = req.body;

    const response = await imagekit.upload({
      file: fileName,
      fileName: `product-${Date.now()}.jpg`,
      folder: "/products",
    });

    res.status(201).json({
      file_url: response.url,
      fileId: response.fileId,
    });
  } catch (error) {
    next(error);
  }
};

// delete product image
export const deleteProductImage = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { fileId } = req.body;

    const response = await imagekit.deleteFile(fileId);

    res.status(200).json({
      success: true,
      response,
    });
  } catch (error) {
    next(error);
  }
};


export const createProduct = async (
  req: any,
  res: Response,
  next: NextFunction
) => {
  try {
    const {
      title,
      short_description,
      detailed_description,
      warranty,
      custom_specifications,
      slug,
      tags,
      cash_on_delivery,
      brand,
      video_url,
      category,
      colors = [],
      sizes = [],
      discountCodes = [],
      stock,
      sale_price,
      regular_price,
      subCategory,
      customProperties = {},
      properties = {},
      specifications = {},
      images = []
    } = req.body;

    const requiredFields: Record<string, string> = {
      title: 'Product title',
      slug: 'Product slug',
      short_description: 'Short description',
      detailed_description: 'Detailed description',
      category: 'Category',
      subCategory: 'Subcategory',
      sale_price: 'Sale price',
      regular_price: 'Regular price',
      stock: 'Stock',
      warranty: 'Warranty',
      tags: 'Tags'
    };

    for (const [field, label] of Object.entries(requiredFields)) {
      if (!req.body[field] || (typeof req.body[field] === 'string' && !req.body[field].trim())) {
        return next(new ValidationError(`${label} is required`));
      }
    }

    if (!images || !Array.isArray(images) || images.length === 0) {
      return next(new ValidationError("At least one product image is required"));
    }

    const validImages = images.filter((img: any) =>
      img && typeof img === 'object' && img.fileId && img.file_url
    );

    if (validImages.length === 0) {
      return next(new ValidationError("Valid product images are required"));
    }

    if (!req.seller?.id) {
      return next(new AuthError("Only seller can create products!"));
    }

    if (!req.seller?.shop?.id) {
      return next(new AuthError("Seller must have a shop to create products!"));
    }

    const slugChecking = await prisma.products.findUnique({
      where: { slug: slug.trim() },
    });

    if (slugChecking) {
      return next(
        new ValidationError("Slug already exists! Please use a different slug!")
      );
    }

    // ✅ Corrected typing
    let processedTags: string[] = [];
    if (typeof tags === 'string') {
      processedTags = tags.split(',')
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0);
    } else if (Array.isArray(tags)) {
      processedTags = tags.map(tag => String(tag).trim()).filter(tag => tag.length > 0);
    }

    let processedSpecifications: Record<string, any> = {};
    if (specifications && Array.isArray(specifications)) {
      specifications.forEach((spec: any) => {
        if (spec && spec.key && spec.value) {
          processedSpecifications[spec.key.trim()] = spec.value;
        }
      });
    } else if (custom_specifications && typeof custom_specifications === 'object') {
      processedSpecifications = custom_specifications;
    }

    let processedProperties: Record<string, any> = {};
    if (properties && Array.isArray(properties)) {
      properties.forEach((prop: any) => {
        if (prop && prop.key && prop.value) {
          processedProperties[prop.key.trim()] = prop.value;
        }
      });
    } else if (customProperties && typeof customProperties === 'object') {
      processedProperties = customProperties;
    }

    let cashOnDeliveryValue = 'no';
    if (cash_on_delivery === true || cash_on_delivery === 'true' || cash_on_delivery === 'yes') {
      cashOnDeliveryValue = 'yes';
    }

    const stockValue = parseInt(String(stock), 10);
    const salePriceValue = parseFloat(String(sale_price));
    const regularPriceValue = parseFloat(String(regular_price));

    if (isNaN(stockValue) || stockValue < 1) {
      return next(new ValidationError("Stock must be a valid number greater than 0"));
    }

    if (isNaN(salePriceValue) || salePriceValue < 0) {
      return next(new ValidationError("Sale price must be a valid number"));
    }

    if (isNaN(regularPriceValue) || regularPriceValue < 0) {
      return next(new ValidationError("Regular price must be a valid number"));
    }

    if (salePriceValue >= regularPriceValue) {
      return next(new ValidationError("Sale price must be less than regular price"));
    }

    // ✅ Type-corrected discount codes
    let processedDiscountCodes: string[] = [];
    if (Array.isArray(discountCodes)) {
      processedDiscountCodes = discountCodes
        .map(code => String(code).trim())
        .filter(code => code.length > 0);
    }

    const newProduct = await prisma.products.create({
      data: {
        title: title.trim(),
        short_description: short_description.trim(),
        detailed_description: detailed_description,
        warranty: warranty.trim(),
        cashOnDelivery: cashOnDeliveryValue,
        slug: slug.trim(),
        shopId: req.seller.shop.id,
        tags: processedTags,
        brand: brand?.trim() || null,
        video_url: video_url?.trim() || null,
        category: category.trim(),
        subCategory: subCategory.trim(),
        colors: Array.isArray(colors) ? colors : [],
        sizes: Array.isArray(sizes) ? sizes : [],
        discount_codes: processedDiscountCodes,
        stock: stockValue,
        sale_price: salePriceValue,
        regular_price: regularPriceValue,
        custom_properties: processedProperties,
        custom_specifications: processedSpecifications,
        images: {
          create: validImages.map((img: any) => ({
            file_id: img.fileId,
            url: img.file_url,
          })),
        }
      },
      include: {
        images: true,
      },
    });

    res.status(201).json({
      success: true,
      data: newProduct,
      message: "Product created successfully"
    });

  } catch (error: any) {
    console.error('Create product error:', error);

    if (error.code === 'P2002') {
      return next(new ValidationError("A product with this slug already exists"));
    }

    if (error.code === 'P2003') {
      return next(new ValidationError("Invalid reference to related data"));
    }

    if (error.code === 'P2025') {
      return next(new ValidationError("Referenced record not found"));
    }

    if (error.name === 'ValidationError' || error.name === 'AuthError') {
      return next(error);
    }

    next(new Error("Failed to create product. Please try again."));
  }
};
// get logged in seller products
export const getShopProducts = async (
  req: any,
  res: Response,
  next: NextFunction
) => {
  try {
    const products = await prisma.products.findMany({
      where: {
        shopId: req?.seller?.shop?.id,
      },
      include: {
        images: true,
      },
    });

    res.status(201).json({
      success: true,
      products,
    });
  } catch (error) {
    next(error);
  }
};
// delete product
export const deleteProduct = async (
  req: any,
  res: Response,
  next: NextFunction
) => {
  try {
    const { productId } = req.params;
    const sellerId = req.seller?.shop?.id;

    const product = await prisma.products.findUnique({
      where: { id: productId },
      select: { id: true, shopId: true, isDeleted: true },
    });

    if (!product) {
      return next(new ValidationError("Product not found"));
    }

    if (product.shopId !== sellerId) {
      return next(new ValidationError("Unauthorized action"));
    }

    if (product.isDeleted) {
      return next(new ValidationError("Product is already deleted"));
    }

    const deletedProduct = await prisma.products.update({
      where: { id: productId },
      data: {
        isDeleted: true,
        deletedAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from now
      },
    });

    return res.status(200).json({
      message:
        "Product is scheduled for deletion in 24 hours. You can restore it within this period.",
      deletedAt: deletedProduct.deletedAt,
    });
  } catch (error) {
    return next(error);
  }
};
// restore product
export const restoreProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { productId } = req.params;
    const sellerId = (req as any).seller?.shop?.id;
    
    const product = await prisma.products.findUnique({
      where: { id: productId },
      select: { id: true, shopId: true, isDeleted: true },
    });
    
    if (!product) {
      return next(new ValidationError("Product not found"));
    }
    
    if (product.shopId !== sellerId) {
      return next(new ValidationError("Unauthorized action"));
    }
    
    if (!product.isDeleted) {
      return res.status(400).json({ message: "Product is not in deleted state" });
    }
    
    await prisma.products.update({
      where: { id: productId },
      data: {
        isDeleted: false,
        deletedAt: null,
      },
    });
    
    return res.status(200).json({
      message: "Product restored successfully",
    });
  } catch (error) {
    return next(error);
  }
};
//getAllProducts
// Fixed getAllProducts function
export const getAllProducts = async (req: Request, res: Response) => {
  try {
    const type = req.query.type as string;
    const skip = Number(req.query.skip) || 0;
    const limit = Number(req.query.limit) || 10;

    // Option 1: Show all non-deleted products (simplest fix)
    const baseFilter: Prisma.productsWhereInput = {
      isDeleted: false,
    };

    // Option 2: If you want to filter by date ranges, use this instead:
    /*
    const now = new Date();
    const baseFilter: Prisma.productsWhereInput = {
      isDeleted: false,
      OR: [
        // Products with no time restrictions
        {
          AND: [
            { starting_date: null },
            { ending_date: null }
          ]
        },
        // Products that are currently active (within date range)
        {
          AND: [
            { starting_date: { lte: now } },
            { ending_date: { gte: now } }
          ]
        },
        // Products with only starting_date (no end date)
        {
          AND: [
            { starting_date: { lte: now } },
            { ending_date: null }
          ]
        }
      ]
    };
    */

    const orderBy: Prisma.productsOrderByWithRelationInput =
      type === 'latest'
        ? { createdAt: 'desc' }
        : { totalSales: 'desc' };

    const [products, total, top10Products] = await Promise.all([
      prisma.products.findMany({
        skip,
        take: limit,
        include: {
          images: true,
          shop: true,
        },
        where: baseFilter,
        orderBy,
      }),
      prisma.products.count({
        where: baseFilter,
      }),
      prisma.products.findMany({
        take: 10,
        include: {
          images: true,
          shop: true,
        },
        where: baseFilter,
        orderBy: {
          totalSales: 'desc',
        },
      }),
    ]);

    console.log(`Found ${products.length} products out of ${total} total`); // Add this for debugging

    return res.status(200).json({
      products,
      total,
      top10Products,
    });
  } catch (error) {
    console.error('Error in getAllProducts:', error);
    return res.status(500).json({ message: 'Something went wrong' });
  }
};
// get product details
export const getProductDetails = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const product = await prisma.products.findUnique({
            where: {
                slug: req.params.slug!,
            },
            include: {
                images: true,
                shop: true,
            },
        });

        res.status(201).json({
            success: true,
            product,
        });
    } catch (error) {
        next(error);
    }
};
// get filtered products
// Fixed getFilteredProducts function in product.controller.ts
export const getFilteredProducts = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const {
      priceRange = "0,10000",
      categories = "",
      colors = "",
      sizes = "",
      page = 1,
      limit = 12,
    } = req.query;

    // Parse price range
    const parsedPriceRange = String(priceRange).split(",").map(Number);
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);
    const skip = (parsedPage - 1) * parsedLimit;

    console.log("🔍 Received query params:", {
      priceRange,
      categories,
      colors,
      sizes,
      page: parsedPage,
      limit: parsedLimit
    });

    // Build filters - Start with base filter for non-deleted products
    const filters: any = {
      isDeleted: false,
      sale_price: {
        gte: parsedPriceRange[0] || 0,
        lte: parsedPriceRange[1] || 10000,
      },
    };

    // ✅ Fix category filtering - use "category" field instead of "categoryId"
    if (categories && String(categories).trim()) {
      const categoryList = String(categories)
        .split(",")
        .map(cat => cat.trim())
        .filter(cat => cat.length > 0);
      
      if (categoryList.length > 0) {
        filters.category = {
          in: categoryList,
        };
      }
    }

    // ✅ Fix color filtering - check if colors array contains any of the selected colors
    if (colors && String(colors).trim()) {
      const colorList = String(colors)
        .split(",")
        .map(color => color.trim())
        .filter(color => color.length > 0);
      
      if (colorList.length > 0) {
        filters.colors = {
          hasSome: colorList,
        };
      }
    }

    // ✅ Fix size filtering - check if sizes array contains any of the selected sizes
    if (sizes && String(sizes).trim()) {
      const sizeList = String(sizes)
        .split(",")
        .map(size => size.trim())
        .filter(size => size.length > 0);
      
      if (sizeList.length > 0) {
        filters.sizes = {
          hasSome: sizeList,
        };
      }
    }

    console.log("🔧 Applied filters:", JSON.stringify(filters, null, 2));

    // Fetch products and count in parallel
    const [products, total] = await Promise.all([
      prisma.products.findMany({
        where: filters,
        skip,
        take: parsedLimit,
        include: {
          images: true,
          shop: {
            select: {
              id: true,
              name: true,
              avatar: true,
              ratings: true,
            }
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      prisma.products.count({ where: filters }),
    ]);

    console.log(`📦 Found ${products.length} products out of ${total} total`);

    // ✅ Return consistent response format that matches frontend expectations
    return res.status(200).json({ 
      success: true,
      products, 
      total,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        totalPages: Math.ceil(total / parsedLimit),
        total,
      }
    });
  } catch (error) {
    console.error("❌ Error in getFilteredProducts:", error);
    return next(error);
  }
};
export const getFilteredEvents = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const {
      priceRange = "0,10000",
      categories = [],
      colors = [],
      sizes = [],
      startDate,
      endDate,
      search = "",
      page = 1,
      limit = 12,
    } = req.query;

    // Parse numeric values
    const parsedPriceRange = String(priceRange).split(",").map(Number);
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);
    const skip = (parsedPage - 1) * parsedLimit;

    // Build filters
    const filters: any = {
      sale_price: {
        gte: parsedPriceRange[0],
        lte: parsedPriceRange[1],
      },
    };

    // Optional: category filter
    if (categories && (Array.isArray(categories) ? categories.length : categories)) {
      filters.categoryId = {
        in: Array.isArray(categories) ? categories : [categories],
      };
    }

    // Optional: color filter
    if (colors && (Array.isArray(colors) ? colors.length : colors)) {
      filters.colors = {
        hasSome: Array.isArray(colors) ? colors : [colors],
      };
    }

    // Optional: size filter
    if (sizes && (Array.isArray(sizes) ? sizes.length : sizes)) {
      filters.sizes = {
        hasSome: Array.isArray(sizes) ? sizes : [sizes],
      };
    }

    // Optional: date range filter
    if (startDate && endDate) {
      filters.starting_date = {
        gte: new Date(String(startDate)),
        lte: new Date(String(endDate)),
      };
    }

    // Optional: search filter
    if (search) {
      filters.name = {
        contains: String(search),
        mode: "insensitive",
      };
    }

    // Fetch data
    const [products, total] = await Promise.all([
      prisma.products.findMany({
        where: filters,
        skip,
        take: parsedLimit,
        include: {
          images: true,
          shop: true,
        },
      }),
      prisma.products.count({ where: filters }),
    ]);

    res.json({ products, total });
  } catch (error) {
    next(error);
  }
};
// Search products
export const searchProducts = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const query = req.query.q as string;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({ message: "Search query is required." });
    }

    const products = await prisma.products.findMany({
      where: {
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { slug: { contains: query, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        title: true,
        slug: true,
      },
      take: 10,
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({ products });
  } catch (error) {
    return next(error);
  }
};

// Get filtered offers - products with discounts
export const getOffers = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const {
      priceRange = "0,10000",
      categories = "",
      colors = "",
      sizes = "",
      discountRanges = "",
      minDiscount = "0",
      page = 1,
      limit = 12,
    } = req.query;

    // Parse parameters
    const parsedPriceRange = String(priceRange).split(",").map(Number);
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);
    const parsedMinDiscount = Number(minDiscount);
    const skip = (parsedPage - 1) * parsedLimit;

    console.log("🎁 Received offer query params:", {
      priceRange,
      categories,
      colors,
      sizes,
      discountRanges,
      minDiscount: parsedMinDiscount,
      page: parsedPage,
      limit: parsedLimit
    });

    // Build base filters for offers (products with discounts)
    const filters: any = {
      isDeleted: false,
      // Only show products where sale_price < regular_price (i.e., has discount)
      sale_price: {
        gte: parsedPriceRange[0] || 0,
        lte: parsedPriceRange[1] || 10000,
        lt: prisma.products.fields.regular_price, // sale_price < regular_price
      },
      regular_price: {
        gt: 0, // Ensure regular_price is set
      },
    };

    // Add minimum discount percentage filter
    if (parsedMinDiscount > 0) {
      // Calculate discount percentage: ((regular_price - sale_price) / regular_price) * 100
      // For minimum discount filter, we need: discount% >= minDiscount
      // Which means: ((regular_price - sale_price) / regular_price) * 100 >= minDiscount
      // Rearranging: sale_price <= regular_price * (100 - minDiscount) / 100
      const maxSalePriceRatio = (100 - parsedMinDiscount) / 100;
      
      // We'll handle this in the raw query since Prisma doesn't support complex field comparisons
      // For now, we'll filter in JavaScript after fetching
    }

    // Category filtering
    if (categories && String(categories).trim()) {
      const categoryList = String(categories)
        .split(",")
        .map(cat => cat.trim())
        .filter(cat => cat.length > 0);
      
      if (categoryList.length > 0) {
        filters.category = {
          in: categoryList,
        };
      }
    }

    // Color filtering
    if (colors && String(colors).trim()) {
      const colorList = String(colors)
        .split(",")
        .map(color => color.trim())
        .filter(color => color.length > 0);
      
      if (colorList.length > 0) {
        filters.colors = {
          hasSome: colorList,
        };
      }
    }

    // Size filtering
    if (sizes && String(sizes).trim()) {
      const sizeList = String(sizes)
        .split(",")
        .map(size => size.trim())
        .filter(size => size.length > 0);
      
      if (sizeList.length > 0) {
        filters.sizes = {
          hasSome: sizeList,
        };
      }
    }

    console.log("🔧 Applied offer filters:", JSON.stringify(filters, null, 2));

    // Fetch products with discounts
    let [allProducts, totalWithoutDiscountFilter] = await Promise.all([
      prisma.products.findMany({
        where: {
          isDeleted: false,
          sale_price: {
            gte: parsedPriceRange[0] || 0,
            lte: parsedPriceRange[1] || 10000,
          },
          regular_price: {
            gt: 0,
          },
          // Apply other filters except discount-related ones
          ...(filters.category && { category: filters.category }),
          ...(filters.colors && { colors: filters.colors }),
          ...(filters.sizes && { sizes: filters.sizes }),
        },
        include: {
          images: true,
          shop: {
            select: {
              id: true,
              name: true,
              avatar: true,
              ratings: true,
            }
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      prisma.products.count({
        where: {
          isDeleted: false,
          sale_price: {
            gte: parsedPriceRange[0] || 0,
            lte: parsedPriceRange[1] || 10000,
          },
          regular_price: {
            gt: 0,
          },
          ...(filters.category && { category: filters.category }),
          ...(filters.colors && { colors: filters.colors }),
          ...(filters.sizes && { sizes: filters.sizes }),
        },
      }),
    ]);

    // Filter products that actually have discounts and meet discount criteria
    const productsWithDiscounts = allProducts.filter(product => {
      const hasDiscount = product.sale_price < product.regular_price;
      if (!hasDiscount) return false;

      // Calculate discount percentage
      const discountPercent = ((product.regular_price - product.sale_price) / product.regular_price) * 100;
      
      // Check minimum discount filter
      if (parsedMinDiscount > 0 && discountPercent < parsedMinDiscount) {
        return false;
      }

      // Check discount range filters
      if (discountRanges && String(discountRanges).trim()) {
        const selectedRanges = String(discountRanges).split(",").map(r => r.trim()).filter(r => r.length > 0);
        if (selectedRanges.length > 0) {
          const matchesRange = selectedRanges.some(range => {
            switch(range) {
              case '10% - 25% Off':
                return discountPercent >= 10 && discountPercent <= 25;
              case '25% - 50% Off':
                return discountPercent >= 25 && discountPercent <= 50;
              case '50% - 75% Off':
                return discountPercent >= 50 && discountPercent <= 75;
              case '75%+ Off':
                return discountPercent >= 75;
              default:
                return false;
            }
          });
          if (!matchesRange) return false;
        }
      }

      return true;
    });

    // Add discount percentage to each product
    const enrichedProducts = productsWithDiscounts.map(product => ({
      ...product,
      discountPercent: Math.round(((product.regular_price - product.sale_price) / product.regular_price) * 100),
      savings: product.regular_price - product.sale_price,
    }));

    // Sort by discount percentage (highest discounts first)
    enrichedProducts.sort((a, b) => b.discountPercent - a.discountPercent);

    // Apply pagination to filtered results
    const total = enrichedProducts.length;
    const paginatedProducts = enrichedProducts.slice(skip, skip + parsedLimit);

    console.log(`🎁 Found ${paginatedProducts.length} offers out of ${total} total offers`);

    // Return consistent response format
    return res.status(200).json({ 
      success: true,
      products: paginatedProducts, 
      total,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        totalPages: Math.ceil(total / parsedLimit),
        total,
      }
    });
  } catch (error) {
    console.error("❌ Error in getOffers:", error);
    return next(error);
  }
};

// Get top offers (highest discount percentages)
export const getTopOffers = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const limit = Number(req.query.limit) || 10;

    // Fetch products with discounts
    const products = await prisma.products.findMany({
      where: {
        isDeleted: false,
        regular_price: {
          gt: 0,
        },
      },
      include: {
        images: true,
        shop: {
          select: {
            id: true,
            name: true,
            avatar: true,
            ratings: true,
          }
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Filter and calculate discounts
    const productsWithDiscounts = products
      .filter(product => product.sale_price < product.regular_price)
      .map(product => ({
        ...product,
        discountPercent: Math.round(((product.regular_price - product.sale_price) / product.regular_price) * 100),
        savings: product.regular_price - product.sale_price,
      }))
      .sort((a, b) => b.discountPercent - a.discountPercent)
      .slice(0, limit);

    return res.status(200).json({
      success: true,
      offers: productsWithDiscounts,
      total: productsWithDiscounts.length,
    });
  } catch (error) {
    console.error("❌ Error in getTopOffers:", error);
    return next(error);
  }
};

// Get flash deals (limited time offers - you can customize this logic)
export const getFlashDeals = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const limit = Number(req.query.limit) || 6;
    
    // Get products with high discounts (50%+ off) as flash deals
    const products = await prisma.products.findMany({
      where: {
        isDeleted: false,
        regular_price: {
          gt: 0,
        },
        // You could add time-based filters here if you have date fields
        // starting_date: { lte: new Date() },
        // ending_date: { gte: new Date() },
      },
      include: {
        images: true,
        shop: {
          select: {
            id: true,
            name: true,
            avatar: true,
            ratings: true,
          }
        },
      },
      take: 50, // Get more to filter from
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Filter for flash deals (50%+ discount)
    const flashDeals = products
      .filter(product => {
        const hasDiscount = product.sale_price < product.regular_price;
        if (!hasDiscount) return false;
        
        const discountPercent = ((product.regular_price - product.sale_price) / product.regular_price) * 100;
        return discountPercent >= 50; // 50%+ discount for flash deals
      })
      .map(product => ({
        ...product,
        discountPercent: Math.round(((product.regular_price - product.sale_price) / product.regular_price) * 100),
        savings: product.regular_price - product.sale_price,
      }))
      .sort((a, b) => b.discountPercent - a.discountPercent)
      .slice(0, limit);

    return res.status(200).json({
      success: true,
      flashDeals,
      total: flashDeals.length,
    });
  } catch (error) {
    console.error("❌ Error in getFlashDeals:", error);
    return next(error);
  }
};

// Get offer statistics
export const getOfferStats = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Get all non-deleted products
    const allProducts = await prisma.products.findMany({
      where: {
        isDeleted: false,
        regular_price: {
          gt: 0,
        },
      },
      select: {
        id: true,
        sale_price: true,
        regular_price: true,
        category: true,
      },
    });

    // Calculate statistics
    const productsWithDiscounts = allProducts.filter(p => p.sale_price < p.regular_price);
    const totalProducts = allProducts.length;
    const totalOffers = productsWithDiscounts.length;
    const offerPercentage = totalProducts > 0 ? Math.round((totalOffers / totalProducts) * 100) : 0;

    // Calculate average discount
    const totalDiscountPercent = productsWithDiscounts.reduce((sum, product) => {
      const discount = ((product.regular_price - product.sale_price) / product.regular_price) * 100;
      return sum + discount;
    }, 0);
    const averageDiscount = totalOffers > 0 ? Math.round(totalDiscountPercent / totalOffers) : 0;

    // Category-wise offer count
    const categoryStats: Record<string, number> = {};
    productsWithDiscounts.forEach(product => {
      if (product.category) {
        categoryStats[product.category] = (categoryStats[product.category] || 0) + 1;
      }
    });

    return res.status(200).json({
      success: true,
      stats: {
        totalProducts,
        totalOffers,
        offerPercentage,
        averageDiscount,
        categoryStats,
      },
    });
  } catch (error) {
    console.error("❌ Error in getOfferStats:", error);
    return next(error);
  }
};

export const getAllShops = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const skip = Number(req.query.skip) || 0;
    const limit = Number(req.query.limit) || 12;
    const page = Number(req.query.page) || 1;
    const actualSkip = page > 1 ? (page - 1) * limit : skip;

    console.log("📋 Getting all shops with pagination:", { page, limit, skip: actualSkip });

    // Get shops with all necessary fields
    const [shops, total] = await Promise.all([
      prisma.shops.findMany({
        skip: actualSkip,
        take: limit,
        include: {
          sellers: {
            select: {
              id: true,
              name: true,
              email: true,
            }
          },
          _count: {
            select: {
              products: {
                where: {
                  isDeleted: false
                }
              },
              orders: true,
            }
          }
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      prisma.shops.count(),
    ]);

    console.log(`📋 Retrieved ${shops.length} shops from database`);

    // Process each shop and add calculated data
    const processedShops = await Promise.all(
      shops.map(async (shop) => {
        try {
          // Calculate total sales from orders
          const orders = await prisma.orders.findMany({
            where: { shopId: shop.id },
            select: { total: true }
          });

          const totalSales = orders.reduce((sum, order) => sum + (order.total || 0), 0);

          // Get avatar image if imagesId exists
          let avatar = null;
          if (shop.imagesId) {
            try {
              const avatarImage = await prisma.images.findUnique({
                where: { id: shop.imagesId },
                select: { url: true, file_id: true }
              });
              if (avatarImage) {
                avatar = {
                  url: avatarImage.url,
                  file_id: avatarImage.file_id
                };
              }
            } catch (avatarError) {
              console.warn(`Failed to fetch avatar for shop ${shop.id}:`, avatarError);
            }
          }

          return {
            id: shop.id,
            name: shop.name,
            bio: shop.bio,
            avatar,
            coverBanner: shop.coverBanner,
            address: shop.address,
            category: shop.category,
            opening_hours: shop.opening_hours,
            website: shop.website,
            socialLinks: shop.socialLinks,
            ratings: shop.ratings,
            followers: shop.followers,
            totalSales,
            _count: shop._count,
            sellers: shop.sellers,
            createdAt: shop.createdAt,
            updatedAt: shop.updatedAt,
          };
        } catch (shopError) {
          console.error(`Error processing shop ${shop.id}:`, shopError);
          // Return minimal shop data on error
          return {
            id: shop.id,
            name: shop.name,
            bio: shop.bio,
            avatar: null,
            coverBanner: shop.coverBanner,
            address: shop.address,
            category: shop.category,
            opening_hours: shop.opening_hours,
            website: shop.website,
            socialLinks: shop.socialLinks,
            ratings: shop.ratings,
            followers: shop.followers,
            totalSales: 0,
            _count: shop._count,
            sellers: shop.sellers,
            createdAt: shop.createdAt,
            updatedAt: shop.updatedAt,
          };
        }
      })
    );

    console.log(`📋 Successfully processed ${processedShops.length} shops out of ${total} total`);

    return res.status(200).json({
      success: true,
      shops: processedShops,
      total,
      pagination: {
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        total,
      }
    });
  } catch (error: any) {
    console.error('❌ Error in getAllShops:', error);
    
    return res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch shops',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
      shops: [],
      total: 0,
      pagination: {
        page: 1,
        limit: 12,
        totalPages: 0,
        total: 0,
      }
    });
  }
};

// Fixed getFilteredShops function
export const getFilteredShops = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const {
      categories = "",
      countries = "",
      page = 1,
      limit = 12,
    } = req.query;

    const parsedPage = Number(page);
    const parsedLimit = Number(limit);
    const skip = (parsedPage - 1) * parsedLimit;

    console.log("🔍 Received shop query params:", {
      categories,
      countries,
      page: parsedPage,
      limit: parsedLimit
    });

    // Build filters for shops
    const filters: Prisma.shopsWhereInput = {};

    // Category filtering
    if (categories && String(categories).trim()) {
      const categoryList = String(categories)
        .split(",")
        .map(cat => cat.trim())
        .filter(cat => cat.length > 0);
      
      if (categoryList.length > 0) {
        filters.category = {
          in: categoryList,
        };
      }
    }

    // Country filtering - improved approach
    if (countries && String(countries).trim()) {
      const countryList = String(countries)
        .split(",")
        .map(country => country.trim())
        .filter(country => country.length > 0);
      
      if (countryList.length > 0) {
        // Create OR conditions for each country in address
        filters.OR = countryList.map(country => ({
          address: {
            contains: country,
            mode: "insensitive" as Prisma.QueryMode,
          }
        }));
      }
    }

    console.log("🔧 Applied shop filters:", JSON.stringify(filters, null, 2));

    // Get filtered shops
    const [shops, total] = await Promise.all([
      prisma.shops.findMany({
        where: filters,
        skip,
        take: parsedLimit,
        include: {
          sellers: {
            select: {
              id: true,
              name: true,
              email: true,
            }
          },
          _count: {
            select: {
              products: {
                where: {
                  isDeleted: false
                }
              },
              orders: true,
            }
          }
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      prisma.shops.count({ where: filters }),
    ]);

    console.log(`📋 Retrieved ${shops.length} filtered shops from database`);

    // Process shops similar to getAllShops
    const processedShops = await Promise.all(
      shops.map(async (shop) => {
        try {
          // Calculate total sales from orders
          const orders = await prisma.orders.findMany({
            where: { shopId: shop.id },
            select: { total: true }
          });

          const totalSales = orders.reduce((sum, order) => sum + (order.total || 0), 0);

          // Get avatar image if imagesId exists
          let avatar = null;
          if (shop.imagesId) {
            try {
              const avatarImage = await prisma.images.findUnique({
                where: { id: shop.imagesId },
                select: { url: true, file_id: true }
              });
              if (avatarImage) {
                avatar = {
                  url: avatarImage.url,
                  file_id: avatarImage.file_id
                };
              }
            } catch (avatarError) {
              console.warn(`Failed to fetch avatar for shop ${shop.id}:`, avatarError);
            }
          }

          return {
            id: shop.id,
            name: shop.name,
            bio: shop.bio,
            avatar,
            coverBanner: shop.coverBanner,
            address: shop.address,
            category: shop.category,
            opening_hours: shop.opening_hours,
            website: shop.website,
            socialLinks: shop.socialLinks,
            ratings: shop.ratings,
            followers: shop.followers,
            totalSales,
            _count: shop._count,
            sellers: shop.sellers,
            createdAt: shop.createdAt,
            updatedAt: shop.updatedAt,
          };
        } catch (shopError) {
          console.error(`Error processing shop ${shop.id}:`, shopError);
          return {
            id: shop.id,
            name: shop.name,
            bio: shop.bio,
            avatar: null,
            coverBanner: shop.coverBanner,
            address: shop.address,
            category: shop.category,
            opening_hours: shop.opening_hours,
            website: shop.website,
            socialLinks: shop.socialLinks,
            ratings: shop.ratings,
            followers: shop.followers,
            totalSales: 0,
            _count: shop._count,
            sellers: shop.sellers,
            createdAt: shop.createdAt,
            updatedAt: shop.updatedAt,
          };
        }
      })
    );

    console.log(`📦 Found ${processedShops.length} filtered shops out of ${total} total`);

    return res.status(200).json({ 
      success: true,
      shops: processedShops, 
      total,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        totalPages: Math.ceil(total / parsedLimit),
        total,
      }
    });
  } catch (error: any) {
    console.error("❌ Error in getFilteredShops:", error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch filtered shops',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
      shops: [],
      total: 0,
      pagination: {
        page: 1,
        limit: 12,
        totalPages: 0,
        total: 0,
      }
    });
  }
};

// Fixed topShops function
export const topShops = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Aggregate total sales per shop from orders
    const topShopsData = await prisma.orders.groupBy({
      by: ["shopId"],
      _sum: {
        total: true,
      },
      orderBy: {
        _sum: {
          total: "desc",
        },
      },
      take: 10,
    });

    console.log(`📊 Found ${topShopsData.length} shops with sales data`);

    // Fetch the corresponding shop details
    const shopIds = topShopsData.map((item) => item.shopId);

    const shops = await prisma.shops.findMany({
      where: {
        id: {
          in: shopIds,
        },
      },
      include: {
        sellers: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        },
        _count: {
          select: {
            products: {
              where: {
                isDeleted: false
              }
            },
            orders: true,
          }
        }
      }
    });

    // Process shops and add avatar data
    const processedShops = await Promise.all(
      shops.map(async (shop) => {
        const salesData = topShopsData.find((s) => s.shopId === shop.id);
        const totalSales = salesData?._sum.total ?? 0;

        // Get avatar image if imagesId exists
        let avatar = null;
        if (shop.imagesId) {
          try {
            const avatarImage = await prisma.images.findUnique({
              where: { id: shop.imagesId },
              select: { url: true, file_id: true }
            });
            if (avatarImage) {
              avatar = {
                url: avatarImage.url,
                file_id: avatarImage.file_id
              };
            }
          } catch (avatarError) {
            console.warn(`Failed to fetch avatar for shop ${shop.id}:`, avatarError);
          }
        }

        return {
          id: shop.id,
          name: shop.name,
          bio: shop.bio,
          avatar,
          coverBanner: shop.coverBanner,
          address: shop.address,
          ratings: shop.ratings,
          followers: shop.followers,
          category: shop.category,
          opening_hours: shop.opening_hours,
          website: shop.website,
          socialLinks: shop.socialLinks,
          totalSales,
          _count: shop._count,
          sellers: shop.sellers,
          createdAt: shop.createdAt,
          updatedAt: shop.updatedAt,
        };
      })
    );

    // Sort by totalSales to ensure proper ordering
    const sortedShops = processedShops
      .sort((a, b) => b.totalSales - a.totalSales)
      .slice(0, 10);

    console.log(`🏆 Returning ${sortedShops.length} top shops`);

    return res.status(200).json({ 
      success: true,
      shops: sortedShops,
      total: sortedShops.length,
    });
  } catch (error: any) {
    console.error("Error fetching top shops:", error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch top shops',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
      shops: [],
      total: 0,
    });
  }
};

import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { Product, Order, Student, WooConfig, OrderStatus, OrderItem } from "./src/types";

const app = express();
const PORT = 3000;

app.use(express.json());

// Path to persist data so it survives restarts/rebuilds
const DB_PATH = path.join(process.cwd(), "data", "db.json");

// Define initial/default products
const DEFAULT_PRODUCTS: Product[] = [
  {
    id: "p1",
    name: "عصير برتقال طبيعي",
    price: 0.50,
    category: "العصائر",
    imageUrl: "https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=400&auto=format&fit=crop&q=80",
    available: true,
  },
  {
    id: "p2",
    name: "عصير ربيع تفاح",
    price: 0.35,
    category: "العصائر",
    imageUrl: "https://images.unsplash.com/photo-1568254183919-78a4f43a2877?w=400&auto=format&fit=crop&q=80",
    available: true,
  },
  {
    id: "p3",
    name: "شيبس ليز بالملح",
    price: 0.25,
    category: "الشيبس",
    imageUrl: "https://images.unsplash.com/photo-1566478989037-eec170784d20?w=400&auto=format&fit=crop&q=80",
    available: true,
  },
  {
    id: "p4",
    name: "شيبس دوريتوس بالجبنة",
    price: 0.30,
    category: "الشيبس",
    imageUrl: "https://images.unsplash.com/photo-1518047601542-79f18c655718?w=400&auto=format&fit=crop&q=80",
    available: true,
  },
  {
    id: "p5",
    name: "سندويشة فلافل بالحمّص والسرطان",
    price: 0.40,
    category: "الوجبات",
    imageUrl: "https://images.unsplash.com/photo-1547058881-aa0edd92aab3?w=400&auto=format&fit=crop&q=80",
    available: true,
  },
  {
    id: "p6",
    name: "سندويشة جبنة قشقوان محمصة",
    price: 0.60,
    category: "الوجبات",
    imageUrl: "https://images.unsplash.com/photo-1525351484163-7529414344d8?w=400&auto=format&fit=crop&q=80",
    available: true,
  },
  {
    id: "p7",
    name: "كعكة بالسمسم مع زعتر وزيت",
    price: 0.30,
    category: "الوجبات",
    imageUrl: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&auto=format&fit=crop&q=80",
    available: true,
  },
  {
    id: "p8",
    name: "بسكويت دايجستف شوكولاتة",
    price: 0.35,
    category: "البسكويت والحلويات",
    imageUrl: "https://images.unsplash.com/photo-1558961303-1d20210f254e?w=400&auto=format&fit=crop&q=80",
    available: true,
  },
  {
    id: "p9",
    name: "ويفر شوكولاتة بالبندق",
    price: 0.20,
    category: "البسكويت والحلويات",
    imageUrl: "https://images.unsplash.com/photo-1590080875515-8a3a8dc5735e?w=400&auto=format&fit=crop&q=80",
    available: true,
  }
];

interface DBState {
  products: Product[];
  orders: Order[];
  wooConfig: WooConfig;
}

let dbState: DBState = {
  products: [...DEFAULT_PRODUCTS],
  orders: [],
  wooConfig: {
    url: "",
    consumerKey: "",
    consumerSecret: "",
    connected: false,
  },
};

// Helper to load db from file
function loadDatabase() {
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (fs.existsSync(DB_PATH)) {
      const content = fs.readFileSync(DB_PATH, "utf-8");
      const parsed = JSON.parse(content);
      dbState = {
        products: parsed.products && parsed.products.length > 0 ? parsed.products : [...DEFAULT_PRODUCTS],
        orders: parsed.orders || [],
        wooConfig: parsed.wooConfig || { url: "", consumerKey: "", consumerSecret: "", connected: false },
      };
      console.log("Database successfully loaded from", DB_PATH);
    } else {
      saveDatabase();
    }
  } catch (err) {
    console.error("Failed to load DB. Initializing with default state:", err);
  }
}

// Helper to save db to file
function saveDatabase() {
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, JSON.stringify(dbState, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to save DB:", err);
  }
}

// Load database immediately upon starting
loadDatabase();

// --- API ENDPOINTS ---

// 1. PRODUCTS API
app.get("/api/products", (req, res) => {
  res.json(dbState.products);
});

app.post("/api/products", (req, res) => {
  const { name, price, category, imageUrl, available } = req.body;
  
  if (!name || isNaN(Number(price))) {
    return res.status(400).json({ error: "اسم المنتج والسعر مطلوبان بشكل صحيح" });
  }

  const newProduct: Product = {
    id: "p_" + Date.now(),
    name,
    price: Number(price),
    category: category || "أخرى",
    imageUrl: imageUrl || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&auto=format&fit=crop&q=80",
    available: available !== undefined ? available : true,
  };

  dbState.products.unshift(newProduct);
  saveDatabase();
  res.status(201).json(newProduct);
});

app.put("/api/products/:id", (req, res) => {
  const { id } = req.params;
  const index = dbState.products.findIndex(p => p.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "المنتج غير موجود" });
  }

  const { name, price, category, imageUrl, available } = req.body;
  dbState.products[index] = {
    ...dbState.products[index],
    name: name !== undefined ? name : dbState.products[index].name,
    price: price !== undefined ? Number(price) : dbState.products[index].price,
    category: category !== undefined ? category : dbState.products[index].category,
    imageUrl: imageUrl !== undefined ? imageUrl : dbState.products[index].imageUrl,
    available: available !== undefined ? available : dbState.products[index].available,
  };

  saveDatabase();
  res.json(dbState.products[index]);
});

app.delete("/api/products/:id", (req, res) => {
  const { id } = req.params;
  const index = dbState.products.findIndex(p => p.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "المنتج غير موجود" });
  }

  dbState.products.splice(index, 1);
  saveDatabase();
  res.json({ success: true, message: "تم حذف المنتج بنجاح" });
});

// 2. ORDERS API
app.get("/api/orders", (req, res) => {
  // Can be filtered by student name for student verification
  const { studentName } = req.query;
  if (studentName) {
    const filtered = dbState.orders.filter(
      order => order.student.fullName.trim().toLowerCase() === (studentName as string).trim().toLowerCase()
    );
    return res.json(filtered);
  }
  res.json(dbState.orders);
});

// Placed order
app.post("/api/orders", async (req, res) => {
  const { student, items, total } = req.body;

  if (!student || !student.fullName || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "بيانات الطالب وعناصر السلة مطلوبة وتفاصيل الطلب بأكملها" });
  }

  const newOrder: Order = {
    id: "O-" + Math.floor(1000 + Math.random() * 9000), // Human-friendly code (e.g. O-4829)
    student,
    items,
    total: Number(total),
    status: "pending",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  // If WooCommerce is configured, let's try to post order to WooCommerce
  if (dbState.wooConfig.connected && dbState.wooConfig.url) {
    try {
      const wooUrl = dbState.wooConfig.url.replace(/\/$/, "");
      const creds = Buffer.from(`${dbState.wooConfig.consumerKey}:${dbState.wooConfig.consumerSecret}`).toString("base64");
      
      // Prepare Line Items
      const lineItems = items.map((item: OrderItem) => {
        return {
          product_id: item.productId.startsWith("p_") || item.productId.startsWith("p") ? undefined : Number(item.productId),
          name: item.productName,
          quantity: item.quantity,
          price: String(item.price),
        };
      }).filter(item => item.product_id !== undefined); // Send items that correspond to WooCommerce actual products

      // Create proper note/billing details
      const wooOrderBody = {
        payment_method: "cod",
        payment_method_title: "الدفع نقداً عند استلام المقصف",
        set_paid: false,
        billing: {
          first_name: student.fullName,
          last_name: `(صف ${student.grade} - ${student.building})`,
          address_1: student.building,
          city: student.grade,
          state: "مدرستنا",
          country: "JO",
        },
        shipping_lines: [
          {
            method_id: "flat_rate",
            method_title: "توصيل للمبنى",
            total: "0.00",
          }
        ],
        line_items: lineItems.length > 0 ? lineItems : items.map(item => ({
          name: item.productName,
          quantity: item.quantity,
          subtotal: String(item.price * item.quantity),
          total: String(item.price * item.quantity),
        })),
        customer_note: `طلب مقصف الطالب: ${student.fullName} | الصف: ${student.grade} | المبنى: ${student.building}`,
      };

      const wooResponse = await fetch(`${wooUrl}/wp-json/wc/v3/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Basic ${creds}`
        },
        body: JSON.stringify(wooOrderBody)
      });

      if (wooResponse.ok) {
        const wooData = await wooResponse.json();
        newOrder.wooOrderId = wooData.id;
        console.log(`Successfully synced order ${newOrder.id} with WooCommerce Order ID ${wooData.id}`);
      } else {
        const errText = await wooResponse.text();
        console.error("WooCommerce order creation failed: ", errText);
      }
    } catch (err) {
      console.error("Error creating WooCommerce order proxying: ", err);
    }
  }

  dbState.orders.unshift(newOrder);
  saveDatabase();
  res.status(201).json(newOrder);
});

// Update order status with WooCommerce synchronization
app.put("/api/orders/:id/status", async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const validStatuses: OrderStatus[] = ["pending", "preparing", "ready", "completed", "cancelled"];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: "حالة الطلب غير صالحة" });
  }

  const index = dbState.orders.findIndex(o => o.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "الطلب غير موجود" });
  }

  dbState.orders[index].status = status;
  dbState.orders[index].updatedAt = new Date().toISOString();

  // If WooCommerce is configured and this order matches a WooCommerce order, update it!
  const wooOrderId = dbState.orders[index].wooOrderId;
  if (dbState.wooConfig.connected && dbState.wooConfig.url && wooOrderId) {
    try {
      const wooUrl = dbState.wooConfig.url.replace(/\/$/, "");
      const creds = Buffer.from(`${dbState.wooConfig.consumerKey}:${dbState.wooConfig.consumerSecret}`).toString("base64");
      
      // Map statuses: 
      // pending -> pending
      // preparing -> processing
      // ready -> on-hold (or processing)
      // completed -> completed
      // cancelled -> cancelled
      let wooStatus = "pending";
      if (status === "preparing") wooStatus = "processing";
      else if (status === "ready") wooStatus = "on-hold";
      else if (status === "completed") wooStatus = "completed";
      else if (status === "cancelled") wooStatus = "cancelled";

      const wooRes = await fetch(`${wooUrl}/wp-json/wc/v3/orders/${wooOrderId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Basic ${creds}`
        },
        body: JSON.stringify({ status: wooStatus })
      });

      if (wooRes.ok) {
        console.log(`Successfully synced status '${status}' for WC Order ${wooOrderId}`);
      } else {
        console.error("Failed to sync status update with WC:", await wooRes.text());
      }
    } catch (err) {
      console.error("Error updating WC status: ", err);
    }
  }

  saveDatabase();
  res.json(dbState.orders[index]);
});

// 3. WOOCOMMERCE SETTINGS & CONNECTIVITY API
app.get("/api/woo/config", (req, res) => {
  // Do not expose sensitive consumerSecret of WooCommerce fully to client
  const clientConfig = {
    url: dbState.wooConfig.url,
    consumerKey: dbState.wooConfig.consumerKey ? `${dbState.wooConfig.consumerKey.substring(0, 8)}...` : "",
    hasSecret: !!dbState.wooConfig.consumerSecret,
    connected: dbState.wooConfig.connected,
  };
  res.json(clientConfig);
});

app.post("/api/woo/config", async (req, res) => {
  const { url, consumerKey, consumerSecret } = req.body;

  if (!url || !consumerKey || !consumerSecret) {
    return res.status(400).json({ error: "جميع الحقول (رابط الموقع، مفتاح المستهلك، وسر المستهلك) مطلوبة" });
  }

  // Set the values
  dbState.wooConfig = {
    url,
    consumerKey,
    consumerSecret,
    connected: false
  };

  // Test connection by fetching system report or status
  try {
    const formattedUrl = url.replace(/\/$/, "");
    const creds = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");
    
    // We fetch products with limit=1 to test credentials
    const response = await fetch(`${formattedUrl}/wp-json/wc/v3/products?per_page=1`, {
      headers: {
        "Authorization": `Basic ${creds}`
      }
    });

    if (response.ok) {
      dbState.wooConfig.connected = true;
      saveDatabase();
      return res.json({ success: true, message: "تم الاتصال بـ WooCommerce بنجاح!" });
    } else {
      const errorText = await response.text();
      console.error("Connection test failed:", errorText);
      dbState.wooConfig.connected = false;
      saveDatabase();
      return res.status(400).json({ 
        error: "فشل الاتصال بموقع WooCommerce. يرجى التحقق من صحة الرابط والمفاتيح المُدخلة وصلاحيات API." 
      });
    }
  } catch (error: any) {
    console.error("Connection server error:", error);
    dbState.wooConfig.connected = false;
    saveDatabase();
    return res.status(500).json({ 
      error: `حدث خطأ في الشبكة أثناء محاولة الاتصال: ${error.message || "خطأ غير معروف"}` 
    });
  }
});

// Clear settings to disconnect
app.post("/api/woo/disconnect", (req, res) => {
  dbState.wooConfig = {
    url: "",
    consumerKey: "",
    consumerSecret: "",
    connected: false
  };
  saveDatabase();
  res.json({ success: true, message: "تم قطع الاتصال بـ WooCommerce" });
});

// Fetch/Pull products from WooCommerce
app.post("/api/woo/sync-products", async (req, res) => {
  if (!dbState.wooConfig.connected || !dbState.wooConfig.url) {
    return res.status(400).json({ error: "الموقع غير متصل بـ WooCommerce بعد. يرجى الاتصال أولاً." });
  }

  try {
    const formattedUrl = dbState.wooConfig.url.replace(/\/$/, "");
    const creds = Buffer.from(`${dbState.wooConfig.consumerKey}:${dbState.wooConfig.consumerSecret}`).toString("base64");
    
    // Fetch products up to 80 products
    const response = await fetch(`${formattedUrl}/wp-json/wc/v3/products?per_page=80&status=publish`, {
      headers: {
        "Authorization": `Basic ${creds}`
      }
    });

    if (!response.ok) {
      const errTxt = await response.text();
      return res.status(400).json({ error: `فشل استرداد المنتجات: ${errTxt}` });
    }

    const wooProducts: any[] = await response.json();

    if (!Array.isArray(wooProducts)) {
      return res.status(400).json({ error: "تنسيق الاستجابة من WooCommerce غير صالح" });
    }

    // Map WooCommerce products to our clean local application format
    const mappedProducts: Product[] = wooProducts.map((p: any) => {
      // Intelligently map categories
      let category: Product["category"] = "أخرى";
      const wooCats = p.categories ? p.categories.map((c: any) => c.name.toLowerCase() || "") : [];
      
      const isJuice = wooCats.some((c: string) => c.includes("عصير") || c.includes("عصائر") || c.includes("juice") || c.includes("beverage"));
      const isChips = wooCats.some((c: string) => c.includes("شيبس") || c.includes("بطاطس") || c.includes("chips") || c.includes("snack"));
      const isMeal = wooCats.some((c: string) => c.includes("وجبة") || c.includes("سندويش") || c.includes("فطور") || c.includes("meal") || c.includes("sandwich"));
      const isSweets = wooCats.some((c: string) => c.includes("بسكويت") || c.includes("شوكولاته") || c.includes("حلوى") || c.includes("biscuit") || c.includes("sweet"));

      if (isJuice) category = "العصائر";
      else if (isChips) category = "الشيبس";
      else if (isMeal) category = "الوجبات";
      else if (isSweets) category = "البسكويت والحلويات";

      // Price mapping
      const price = Number(p.price) || Number(p.regular_price) || 0;

      // Image mapping (take first image if available)
      const imageUrl = p.images && p.images.length > 0 
        ? p.images[0].src 
        : "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&auto=format&fit=crop&q=80";

      return {
        id: String(p.id),
        name: p.name,
        price: price > 0 ? price : 0.50, // default price if not specified
        category,
        imageUrl,
        available: p.stock_status === "instock",
        externalId: p.id
      };
    });

    // Merge or replace products. We can replace to ensure perfect WooCommerce state consistency!
    if (mappedProducts.length > 0) {
      dbState.products = mappedProducts;
      saveDatabase();
      return res.json({ 
        success: true, 
        count: mappedProducts.length, 
        message: `تم مزامنة ${mappedProducts.length} منتجاً بنجاح من WooCommerce!` 
      });
    } else {
      return res.json({ 
        success: true, 
        count: 0, 
        message: "لم يتم العثور على منتجات منشورة في WooCommerce." 
      });
    }

  } catch (error: any) {
    console.error("Sync products error:", error);
    return res.status(500).json({ error: `حدث خطأ في النظام أثناء المزامنة: ${error.message}` });
  }
});


// Helper utility to start server with Vite middleware integration
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Vite Dev Middleware Configuration
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production static directory loading
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Canteen School App server is fully running on: http://localhost:${PORT}`);
  });
}

startServer();

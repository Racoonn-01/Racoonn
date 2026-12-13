"use server";

import { revalidatePath } from "next/cache";
import nodemailer from "nodemailer";
import { appwriteServer } from "@/lib/appwrite/server";
import { ID, Query } from "node-appwrite";

export interface BlogItem {
  id: string;
  title: string;
  category: string;
  excerpt: string;
  status: string;
  date: string;
  views: number;
  readTime: string;
  imageId?: string;
  images?: string[];
  content?: string;
  $id?: string;
}

const DATABASE_ID = process.env.APPWRITE_DATABASE_ID || process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID || "";
const COLLECTION_ID = "blogs";

export async function getBlogsData() {
  try {
    const response = await appwriteServer.databases.listDocuments(
      DATABASE_ID,
      COLLECTION_ID,
      [
        Query.orderDesc("$createdAt")
      ]
    );

    const blogs = response.documents.map((doc: any) => ({
      id: doc.$id,
      title: doc.title,
      excerpt: doc.excerpt,
      category: doc.category,
      content: doc.content,
      imageId: doc.imageId,
      status: doc.status,
      date: doc.date,
      readTime: doc.readTime || "5 min read",
      views: doc.views || 0,
    })) as BlogItem[];

    const totalBlogs = blogs.length;
    const publishedCount = blogs.filter(b => b.status === "Published").length;
    const totalViews = blogs.reduce((acc, curr) => acc + curr.views, 0);

    return {
      totalBlogs,
      publishedCount,
      totalViews,
      blogs
    };
  } catch (error) {
    console.error("Error fetching blogs:", error);
    return {
      totalBlogs: 0,
      publishedCount: 0,
      totalViews: 0,
      blogs: []
    };
  }
}

export async function createBlog(data: {
  title: string;
  excerpt: string;
  category: string;
  content?: string;
  image?: string;
  images?: string[];
  status: "Published" | "Draft" | "Archived";
}) {
  try {
    const slug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    const dateStr = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

    await appwriteServer.databases.createDocument(
      DATABASE_ID,
      COLLECTION_ID,
      ID.unique(),
      {
        title: data.title,
        slug: slug,
        excerpt: data.excerpt,
        category: data.category,
        content: data.content || "",
        imageId: data.image || "",
        images: data.images || [],
        status: data.status,
        date: dateStr,
        readTime: "5 min read",
        views: 0
      }
    );

    revalidatePath("/cms/blogs");

    if (data.status === "Published") {
      notifyBlogSubscribers({ title: data.title, slug, excerpt: data.excerpt }).catch((err) =>
        console.warn("Blog subscriber notification error:", err)
      );
    }

    return { success: true, message: "Blog created successfully" };
  } catch (error) {
    console.error("Error creating blog:", error);
    throw new Error("Failed to create blog");
  }
}

export async function deleteBlog(id: string) {
  try {
    await appwriteServer.databases.deleteDocument(
      DATABASE_ID,
      COLLECTION_ID,
      id
    );
    revalidatePath("/cms/blogs");
    return { success: true, message: "Blog deleted successfully" };
  } catch (error) {
    console.error("Error deleting blog:", error);
    throw new Error("Failed to delete blog");
  }
}

export async function getBlogById(id: string) {
  try {
    const doc = await appwriteServer.databases.getDocument(
      DATABASE_ID,
      COLLECTION_ID,
      id
    );
    return {
      id: doc.$id,
      title: doc.title,
      slug: doc.slug,
      excerpt: doc.excerpt,
      category: doc.category,
      content: doc.content,
      imageId: doc.imageId,
      images: doc.images || [],
      status: doc.status,
      date: doc.date,
      readTime: doc.readTime || "5 min read",
      views: doc.views || 0,
    };
  } catch (error) {
    console.error("Error fetching blog:", error);
    return null;
  }
}

export async function updateBlog(id: string, data: {
  title: string;
  excerpt: string;
  category: string;
  content?: string;
  image?: string;
  images?: string[];
  status: "Published" | "Draft" | "Archived";
}) {
  try {
    const slug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

    await appwriteServer.databases.updateDocument(
      DATABASE_ID,
      COLLECTION_ID,
      id,
      {
        title: data.title,
        slug: slug,
        excerpt: data.excerpt,
        category: data.category,
        content: data.content || "",
        imageId: data.image || "",
        images: data.images || [],
        status: data.status,
      }
    );

    revalidatePath("/cms/blogs");
    revalidatePath(`/cms/blogs/edit/${id}`);
    return { success: true, message: "Blog updated successfully" };
  } catch (error) {
    console.error("Error updating blog:", error);
    throw new Error("Failed to update blog");
  }
}

async function notifyBlogSubscribers(blog: { title: string; slug: string; excerpt: string }) {
  const subsRes = await appwriteServer.databases.listDocuments(
    DATABASE_ID,
    "newsletter_subscribers",
    [Query.equal("status", "subscribed"), Query.limit(5000)]
  );

  if (!subsRes.documents.length) return;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://racoonn.com";
  const blogUrl = `${siteUrl}/blog/${blog.slug}`;

  for (const sub of subsRes.documents) {
    const email = String(sub.email || "").trim();
    const token = String(sub.token || "").trim();
    if (!email) continue;

    const unsubscribeUrl = `${siteUrl}/api/newsletter/unsubscribe?email=${encodeURIComponent(email)}&token=${encodeURIComponent(token)}`;

    try {
      await transporter.sendMail({
        from: `"Racoonn" <${process.env.SMTP_USER || "info@racoonn.com"}>`,
        to: email,
        subject: `New Blog: ${blog.title}`,
        headers: {
          "List-Unsubscribe": `<${unsubscribeUrl}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
            <p style="font-size: 12px; font-weight: bold; color: #F07B75; text-transform: uppercase; letter-spacing: 1px;">New on Racoonn Blog</p>
            <h2 style="color: #1F2937; margin-top: 4px; margin-bottom: 12px;">${blog.title}</h2>
            <p style="font-size: 15px; line-height: 1.6; color: #475569;">${blog.excerpt}</p>
            <div style="margin: 28px 0;">
              <a href="${blogUrl}" style="background-color: #F07B75; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                Read Full Blog
              </a>
            </div>
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
            <p style="font-size: 12px; color: #64748b;">
              Don't want to receive blog updates anymore?
              <a href="${unsubscribeUrl}" style="color: #F07B75; font-weight: bold; text-decoration: underline;">Unsubscribe</a>
            </p>
          </div>
        `,
      });
    } catch (err) {
      console.warn(`Failed to send blog email to ${email}:`, err);
    }
  }
}

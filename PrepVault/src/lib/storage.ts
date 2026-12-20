import { supabase } from "./supabase";

export interface StorageFile {
  name: string;
  title: string;
  url: string;
}

export async function fetchFilesFromFolder(
  folderPath: string,
  bucketName: string = "pdf-library",
): Promise<StorageFile[]> {
  try {
    const { data, error } = await supabase.storage
      .from(bucketName)
      .list(folderPath, {
        limit: 100,
        sortBy: { column: "name", order: "asc" },
      });

    if (error) throw error;
    if (!data) return [];

    const filesWithUrls = await Promise.all(
      data
        .filter((file) => file.name.toLowerCase().endsWith(".pdf"))
        .map(async (file) => {
          const filePath = folderPath
            ? `${folderPath}/${file.name}`
            : file.name;

          // Generate a secure signed URL valid for 3600 seconds (1 hour)
          const { data: signedData, error: signError } = await supabase.storage
            .from(bucketName)
            .createSignedUrl(filePath, 3600);

          if (signError) {
            console.error("Error generating signed URL:", signError);
          }

          const title = file.name
            .replace(/\.[^/.]+$/, "")
            .replace(/[-_]/g, " ")
            .replace(/\b\w/g, (l) => l.toUpperCase());

          return {
            name: file.name,
            title,
            url: signedData?.signedUrl || "",
          };
        }),
    );

    return filesWithUrls.filter((f) => f.url !== "");
  } catch (error) {
    console.error(`Error listing ${bucketName}/${folderPath}:`, error);
    return [];
  }
}

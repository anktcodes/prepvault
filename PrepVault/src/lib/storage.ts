import { supabase } from "./supabase";

export interface StorageFile {
  name: string;
  title: string;
  url: string;
}

export interface FolderFetchResult {
  files: StorageFile[];
  error: string | null;
}

export async function fetchFilesFromFolderResult(
  folderPath: string,
  bucketName: string = "pdf-library",
): Promise<FolderFetchResult> {
  try {
    const { data, error } = await supabase.storage
      .from(bucketName)
      .list(folderPath, {
        limit: 100,
        sortBy: { column: "name", order: "asc" },
      });

    if (error) throw error;
    if (!data) return { files: [], error: null };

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

    return {
      files: filesWithUrls.filter((f) => f.url !== ""),
      error: null,
    };
  } catch (error) {
    console.error(`Error listing ${bucketName}/${folderPath}:`, error);
    return {
      files: [],
      error:
        error instanceof Error
          ? error.message
          : "Network error. Please check your connection and try again.",
    };
  }
}

export async function fetchFilesFromFolder(
  folderPath: string,
  bucketName: string = "pdf-library",
): Promise<StorageFile[]> {
  const result = await fetchFilesFromFolderResult(folderPath, bucketName);
  return result.files;
}

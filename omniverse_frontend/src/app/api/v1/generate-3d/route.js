import formidable from 'formidable';
import { readFileSync, unlinkSync } from 'fs'; 
import { Readable } from 'stream'; // Only need Readable now for Web Stream conversion
// We use the global standard Blob constructor available in the Node.js runtime.

// =================================================================
// NEXT.JS APP ROUTER CONFIGURATION
// =================================================================

// 1. Tell Next.js to use the 'nodejs' runtime for Node.js APIs (like fs and stream)
export const runtime = 'nodejs'; 

// 2. Prevent static caching/prerendering, forcing dynamic request handling
export const dynamic = 'force-dynamic'; 

// 3. The deprecated 'export const config = { api: { bodyParser: false } }' 
// has been REMOVED, as streaming is the default behavior in the App Router.

// =================================================================
// HELPER FUNCTION: PARSE MULTIPART FORM DATA
// =================================================================

/**
 * Parses the incoming Web Standard Request object into files and fields
 * by mocking a Node.js IncomingMessage stream object.
 * @param {Request} request The incoming Next.js App Router Request object
 */
function parseForm(request) {
  return new Promise((resolve, reject) => {
    
    // CRITICAL FIX: Check if request.body exists before proceeding
    if (!request.body) {
        return reject(new Error("Request body stream is missing."));
    }
    
    // 1. Convert Web Standard Request headers to a Node-friendly object
    const headers = Object.fromEntries(request.headers.entries());

    // 2. Create a Node.js Readable stream from the Web ReadableStream.
    // This stream object natively implements all required stream methods (like ._read()), 
    // satisfying formidable.
    const mockIncomingMessage = Readable.from(request.body);
    
    // 3. Attach Node.js IncomingMessage properties that formidable expects 
    // (headers, method) for content-type and content-length checks.
    mockIncomingMessage.headers = headers;
    mockIncomingMessage.method = request.method;

    // 4. Initialize and parse with Formidable
    const form = formidable({});
    
    // Pass the mock Node.js request stream.
    form.parse(mockIncomingMessage, (err, fields, files) => {
      if (err) return reject(err);
      
      // Formidable typically returns fields/files as arrays in Node >= 18
      resolve({ fields, files });
    });
  });
}

// =================================================================
// API HANDLER: POST /api/v1/generate-3d
// =================================================================

export async function POST(request) {
  // CRITICAL: Must match the path where your Rust Actix-Web backend is running
  const RUST_BACKEND_URL = 'http://127.0.0.1:8080/api/v1/generate-3d'; 

  try {
    // 1. Process the incoming multipart form data using the stream mock
    const { files } = await parseForm(request); 

    const imageFile = files.image?.[0];

    if (!imageFile || !imageFile.filepath) {
      return Response.json(
        { success: false, message: 'No valid image file uploaded.' },
        { status: 400 }
      );
    }
    
    // 2. Prepare the file for proxying to the Rust backend
    // Read the temporary file created by formidable into a buffer
    const fileBuffer = readFileSync(imageFile.filepath);

    const formData = new FormData();
    
    // 📌 FINAL FIX: Use the standard global Blob constructor (available in Node runtime)
    // to wrap the Buffer, which satisfies the Web Standard FormData/fetch API requirement.
    const imageBlob = new Blob([fileBuffer], { type: imageFile.mimetype });
    formData.append('image', imageBlob, imageFile.originalFilename);

    // CRITICAL CLEANUP: Delete the temporary file immediately after reading
    unlinkSync(imageFile.filepath); 
    
    // 3. Proxy the request to the Rust backend
    const rustResponse = await fetch(RUST_BACKEND_URL, {
      method: 'POST',
      body: formData,
    });

    // 4. Handle the response from the Rust backend
    const apiResponse = await rustResponse.json();

    if (!apiResponse.success || !rustResponse.ok) {
        // Rust API error
        return Response.json(
            { 
                success: false, 
                message: apiResponse.message || 'AI generation failed on the server.',
                error: apiResponse.data
            },
            { status: rustResponse.status }
        );
    }

    // 5. Success: Extract nested data and return to client
    const { image_url, description } = apiResponse.data;

    return Response.json(
        {
            success: true,
            image_url,
            description,
            message: apiResponse.message 
        },
        { status: 200 }
    );

  } catch (error) {
    console.error('API Route Error:', error);
    return Response.json(
        { success: false, message: 'Internal server error during image processing.' },
        { status: 500 }
    );
  }
}

// =================================================================
// API HANDLER: OPTIONS (CORS Preflight)
// =================================================================

// This is required for CORS to work correctly when making cross-origin requests
export async function OPTIONS() {
  return Response.json({}, { status: 200 });
}
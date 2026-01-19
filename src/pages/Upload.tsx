import React, { useState, useCallback } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Upload as UploadIcon, 
  Link2, 
  FileText, 
  Loader2, 
  Copy, 
  Download, 
  Volume2,
  X,
  CheckCircle2,
  Settings2
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

export default function UploadPage() {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState("");
  const [title, setTitle] = useState("");
  
  // Custom options
  const [showOptions, setShowOptions] = useState(false);
  const [wordLimit, setWordLimit] = useState("");
  const [focusTopic, setFocusTopic] = useState("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setTitle(selectedFile.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      setFile(droppedFile);
      setTitle(droppedFile.name.replace(/\.[^/.]+$/, ""));
    }
  }, []);

  const readFileContent = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string || "");
      reader.onerror = reject;
      reader.readAsText(file);
    });
  };

  const generateSummary = async (content: string, sourceType: string, sourceName?: string) => {
    setLoading(true);
    setSummary("");

    try {
      const { data, error } = await supabase.functions.invoke("summarize", {
        body: { 
          content,
          wordLimit: wordLimit ? parseInt(wordLimit) : undefined,
          focusTopic: focusTopic || undefined,
        },
      });

      if (error) throw error;

      const generatedSummary = data.summary;
      setSummary(generatedSummary);

      // Save to database
      await supabase.from("summaries").insert({
        user_id: user?.id,
        title: title || sourceName || "Untitled Summary",
        original_content: content.slice(0, 10000),
        summary: generatedSummary,
        source_type: sourceType,
        source_name: sourceName,
        word_limit: wordLimit ? parseInt(wordLimit) : null,
        focus_topic: focusTopic || null,
      });

      toast.success("Summary generated successfully!");
    } catch (error: any) {
      console.error("Error generating summary:", error);
      toast.error(error.message || "Failed to generate summary");
    } finally {
      setLoading(false);
    }
  };

  const handleFileSubmit = async () => {
    if (!file) {
      toast.error("Please select a file");
      return;
    }

    try {
      const content = await readFileContent(file);
      await generateSummary(content, "file", file.name);
    } catch (error) {
      toast.error("Failed to read file");
    }
  };

  const handleUrlSubmit = async () => {
    if (!url) {
      toast.error("Please enter a URL");
      return;
    }

    setTitle(url);
    // For URLs, we'll send to the backend which will handle extraction
    await generateSummary(url, "url", url);
  };

  const handleTextSubmit = async () => {
    if (!text) {
      toast.error("Please enter some text");
      return;
    }

    await generateSummary(text, "text", title || "Direct Text");
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(summary);
    toast.success("Copied to clipboard!");
  };

  const downloadSummary = () => {
    const blob = new Blob([summary], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title || "summary"}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Download started!");
  };

  const readAloud = () => {
    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(summary);
      speechSynthesis.speak(utterance);
      toast.success("Reading aloud...");
    } else {
      toast.error("Text-to-speech not supported");
    }
  };

  const clearSummary = () => {
    setSummary("");
    setTitle("");
    setFile(null);
    setUrl("");
    setText("");
  };

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold">Upload & Summarize</h1>
          <p className="text-muted-foreground mt-1">
            Upload files, paste URLs, or enter text to generate AI summaries
          </p>
        </div>

        <Card className="glass shadow-soft">
          <CardContent className="pt-6">
            <Tabs defaultValue="file" className="space-y-6">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="file" className="gap-2">
                  <UploadIcon className="w-4 h-4" />
                  File
                </TabsTrigger>
                <TabsTrigger value="url" className="gap-2">
                  <Link2 className="w-4 h-4" />
                  URL
                </TabsTrigger>
                <TabsTrigger value="text" className="gap-2">
                  <FileText className="w-4 h-4" />
                  Text
                </TabsTrigger>
              </TabsList>

              <TabsContent value="file" className="space-y-4">
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  className="border-2 border-dashed border-border rounded-xl p-8 text-center hover:border-primary transition-colors cursor-pointer"
                  onClick={() => document.getElementById("file-input")?.click()}
                >
                  <input
                    id="file-input"
                    type="file"
                    className="hidden"
                    onChange={handleFileChange}
                    accept=".txt,.pdf,.doc,.docx,.md"
                  />
                  {file ? (
                    <div className="flex items-center justify-center gap-3">
                      <CheckCircle2 className="w-8 h-8 text-green-500" />
                      <div className="text-left">
                        <p className="font-medium">{file.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {(file.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFile(null);
                        }}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <UploadIcon className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                      <p className="font-medium">Drop your file here or click to browse</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Supports TXT, PDF, DOC, DOCX, MD
                      </p>
                    </>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="file-title">Title (optional)</Label>
                  <Input
                    id="file-title"
                    placeholder="Give your summary a title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
              </TabsContent>

              <TabsContent value="url" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="url-input">Video or Article URL</Label>
                  <Input
                    id="url-input"
                    placeholder="Paste a YouTube, Twitter, Instagram, or article URL"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Supported: YouTube, Twitter/X, Instagram, articles, and more
                  </p>
                </div>
              </TabsContent>

              <TabsContent value="text" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="text-title">Title (optional)</Label>
                  <Input
                    id="text-title"
                    placeholder="Give your summary a title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="text-input">Your Text</Label>
                  <Textarea
                    id="text-input"
                    placeholder="Paste or type the text you want to summarize..."
                    className="min-h-[200px]"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                  />
                </div>
              </TabsContent>

              {/* Custom Options */}
              <Collapsible open={showOptions} onOpenChange={setShowOptions}>
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" className="w-full justify-between">
                    <span className="flex items-center gap-2">
                      <Settings2 className="w-4 h-4" />
                      Customize Summary (Optional)
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {showOptions ? "Hide" : "Show"}
                    </span>
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-4 pt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="word-limit">Word Limit</Label>
                      <Input
                        id="word-limit"
                        type="number"
                        placeholder="e.g., 200"
                        value={wordLimit}
                        onChange={(e) => setWordLimit(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="focus-topic">Focus Topic</Label>
                      <Input
                        id="focus-topic"
                        placeholder="e.g., key insights, action items"
                        value={focusTopic}
                        onChange={(e) => setFocusTopic(e.target.value)}
                      />
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>

              {/* Submit Button */}
              <Button
                className="w-full gradient-liora text-white hover:opacity-90"
                onClick={() => {
                  if (file) handleFileSubmit();
                  else if (url) handleUrlSubmit();
                  else if (text) handleTextSubmit();
                  else toast.error("Please provide content to summarize");
                }}
                disabled={loading || (!file && !url && !text)}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating Summary...
                  </>
                ) : (
                  "Generate Summary"
                )}
              </Button>
            </Tabs>
          </CardContent>
        </Card>

        {/* Summary Output */}
        {summary && (
          <Card className="glass shadow-elevated animate-fade-in-up">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>{title || "Summary"}</CardTitle>
                  <CardDescription>AI-generated summary</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="icon" onClick={copyToClipboard}>
                    <Copy className="w-4 h-4" />
                  </Button>
                  <Button variant="outline" size="icon" onClick={downloadSummary}>
                    <Download className="w-4 h-4" />
                  </Button>
                  <Button variant="outline" size="icon" onClick={readAloud}>
                    <Volume2 className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={clearSummary}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none dark:prose-invert">
                <p className="whitespace-pre-wrap">{summary}</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}

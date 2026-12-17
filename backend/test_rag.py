from rag import extract_text, split_text, create_vector_store, search_documents

pdf_path = "uploads/agriculture.pdf"

text = extract_text(pdf_path)

chunks = split_text(text)

index, stored_chunks = create_vector_store(chunks)

question = "What are the benefits of organic farming?"

results = search_documents(question, index, stored_chunks)

print("\nRetrieved Results:")

for result in results:
    print(result)
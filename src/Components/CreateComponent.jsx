import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import imageCompression from "browser-image-compression";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
);

export default function CreateComponent() {
  const [allEstados, setAllEstados] = useState([]);
  const [allCategorias, setAllCategorias] = useState([]);
  const [loading, setLoading] = useState(false);

  // Formulario
  const [componente, setComponente] = useState("");
  const [estadoId, setEstadoId] = useState("");
  const [fileImagen, setFileImagen] = useState(null);
  const [categoriasSeleccionadas, setCategoriasSeleccionadas] = useState([]);

  // Cargar Estados y Categorías
  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: estadosData, error: errorEstados } = await supabase
          .from("Estado")
          .select("id, estado");
        if (errorEstados) throw errorEstados;
        setAllEstados(estadosData);

        const { data: categoriasData, error: errorCategorias } = await supabase
          .from("Categorias")
          .select("id, categoria");
        if (errorCategorias) throw errorCategorias;
        setAllCategorias(categoriasData);
      } catch (err) {
        console.error("Error al traer datos:", err.message);
      }
    };
    fetchData();
  }, []);

  // Manejar selección múltiple de categorías
  const handleCategoriaChange = (e) => {
    const value = e.target.value;
    if (categoriasSeleccionadas.includes(value)) {
      setCategoriasSeleccionadas(categoriasSeleccionadas.filter((c) => c !== value));
    } else {
      setCategoriasSeleccionadas([...categoriasSeleccionadas, value]);
    }
  };

  // Subir imagen al bucket de Supabase
  const uploadImage = async (file) => {
    if (!file) return null;
    try {
      // Opciones de compresión
      const options = {
        maxSizeMB: 0.5, // tamaño máximo en MB
        maxWidthOrHeight: 800, // resolución máxima
        useWebWorker: true,
        fileType: "image/webp",
      };
      const compressedFile = await imageCompression(file, options);

      const fileExt = "webp"; // ya convertido
      const fileName = `${Date.now()}.${fileExt}`;
      const bucketName = "ImagenesComponentes";
      const filePath = `${fileName}`;

      // Subir al bucket
      const { error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(filePath, compressedFile, { upsert: true });
      if (uploadError) throw uploadError;

      // Obtener URL pública con optimización adicional si quieres
      const { publicURL, error: urlError } = supabase.storage
        .from(bucketName)
        .getPublicUrl(filePath);
      if (urlError) throw urlError;

      return `${publicURL}?format=webp&width=800`;
    } catch (err) {
      console.error("Error al subir imagen:", err.message);
      return null;
    }
  };

  // Crear Componente y asignar Categorías
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      let uploadedUrl = null;
      if (fileImagen) {
        uploadedUrl = await uploadImage(fileImagen);
        if (!uploadedUrl) throw new Error("Error subiendo imagen");
      }

      // Insertar componente en "Lista de Componentes"
      const { data: newComponent, error: errorInsert } = await supabase
        .from("Lista de Componentes")
        .insert([
          {
            componente,
            estado_id: parseInt(estadoId),
            url_imagen: uploadedUrl,
          },
        ])
        .select();

      if (errorInsert) throw errorInsert;

      const componenteId = newComponent[0].id;

      // Insertar relaciones en "Relacion Componentes Cagorias"
      const categoriasRelacion = categoriasSeleccionadas.map((catId) => ({
        componente_id: componenteId,
        categoria_id: parseInt(catId),
      }));

      const { error: errorRel } = await supabase
        .from("Relacion Componentes Cagorias")
        .insert(categoriasRelacion);

      if (errorRel) throw errorRel;

      alert("✅ Componente creado con sus categorías asignadas");
      // Resetear formulario
      setComponente("");
      setEstadoId("");
      setFileImagen(null);
      setCategoriasSeleccionadas([]);
    } catch (err) {
      console.error("Error al crear componente:", err.message);
      alert("❌ Error al crear componente");
    } finally {
      setLoading(false);
    }
  };
  return (
        <div className="flex fle-col p-4">
      <h1>Crear Componente</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <input
          type="text"
          placeholder="Nombre del componente"
          value={componente}
          onChange={(e) => setComponente(e.target.value)}
          required
        />

        <select value={estadoId} onChange={(e) => setEstadoId(e.target.value)} required>
          <option value="">Selecciona un Estado</option>
          {allEstados.map((estado) => (
            <option key={estado.id} value={estado.id}>
              {estado.estado}
            </option>
          ))}
        </select>

        <input
          type="file"
          accept="image/*"
          onChange={(e) => setFileImagen(e.target.files[0])}
          required
        />

        <fieldset>
          <legend>Categorías</legend>
          {allCategorias.map((cat) => (
            <label key={cat.id}>
              <input
                type="checkbox"
                value={cat.id}
                checked={categoriasSeleccionadas.includes(cat.id.toString())}
                onChange={handleCategoriaChange}
              />
              {cat.categoria}
            </label>
          ))}
        </fieldset>

        <button type="submit" disabled={loading}>
          {loading ? "Creando..." : "Crear Componente"}
        </button>
      </form>
    </div>
  )
}

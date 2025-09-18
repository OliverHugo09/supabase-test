import { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Button } from "@/components/ui/button";
import { Eye, Pencil, Trash } from "lucide-react";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationPrevious, PaginationNext } from "@/components/ui/pagination";

import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
);

export default function Dashboard() {
  const [components, setComponents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const pageSize = 8;

  const statusMap = {
    1: "Completado",
    2: "Pendiente",
    3: "En proceso",
  };

  const fetchComponents = async (currentPage) => {
    setLoading(true);

    const from = (currentPage - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data, error, count } = await supabase
      .from("Lista de Componentes")
      .select(
        `
        id,
        componente,
        url_imagen,
        estado_id,
        relacion_componentes_categorias (
          categoria_id,
          Categorias (categoria)
        )
      `,
        { count: "exact" }
      )
      .range(from, to);

    if (error) {
      console.error("Error al obtener componentes:", error.message);
    } else {
      const transformed = data.map((item) => ({
        id: item.id,
        name: item.componente,
        image: item.url_imagen,
        status: statusMap[item.estado_id] || "Desconocido",
        categories: item["relacion_componentes_categorias"].map(
          (rel) => rel.Categorias?.categoria
        ),
      }));

      setComponents(transformed);
      setTotalPages(Math.ceil(count / pageSize));
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchComponents(page);
  }, [page]);

  if (loading) {
    return <p className="p-4">Cargando componentes...</p>;
  }

  return (
    <div className="p-4 space-y-4">
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[150px]">Imagen</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Categorías</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {components.map((component) => (
              <TableRow key={component.id}>
                <TableCell>
                  <AspectRatio ratio={16 / 9} className="overflow-hidden rounded">
                    <img
                      src={component.image}
                      alt={component.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </AspectRatio>
                </TableCell>
                <TableCell className="font-medium">{component.name}</TableCell>
                <TableCell>
                  {component.categories.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {component.categories.map((cat, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 text-xs font-medium text-gray-700 bg-gray-100 rounded"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-gray-400 text-sm">Sin categorías</span>
                  )}
                </TableCell>
                <TableCell>
                  {component.status === "Completado" && (
                    <span className="border-1 border-green-500 px-2 py-1 text-xs font-medium text-green-700 bg-green-100 rounded">
                      Activo
                    </span>
                  )}
                  {component.status === "Pendiente" && (
                    <span className="px-2 py-1 text-xs font-medium text-red-700 bg-red-100 rounded">
                      Inactivo
                    </span>
                  )}
                  {component.status === "En proceso" && (
                    <span className="px-2 py-1 text-xs font-medium text-yellow-700 bg-yellow-100 rounded">
                      En proceso
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                <Button size="icon" variant="outline" className="h-8 w-8 mr-2">
                    <Eye className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="outline" className="h-8 w-8 mr-2">
                    <Pencil className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="outline" className="h-8 w-8 text-red-500">
                    <Trash className="h-4 w-4" />
                </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Paginación */}
      <Pagination>
        <PaginationContent className="flex justify-center">
          <PaginationItem>
            <PaginationPrevious
              onClick={() => page > 1 && setPage(page - 1)}
              className={page === 1 ? "pointer-events-none opacity-50" : ""}
            />
          </PaginationItem>
          {[...Array(totalPages)].map((_, i) => (
            <PaginationItem key={i}>
              <PaginationLink
                isActive={page === i + 1}
                onClick={() => setPage(i + 1)}
              >
                {i + 1}
              </PaginationLink>
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext
              onClick={() => page < totalPages && setPage(page + 1)}
              className={page === totalPages ? "pointer-events-none opacity-50" : ""}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}

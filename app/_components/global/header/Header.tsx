import HeaderLocation from "./HeaderLocation";
import HeaderLogo from "./HeaderLogo";
import HeaderNavUser from "./HeaderNavUser";
import HeaderFijo from "./HeaderFijo";

export default function Header() {
  return (
    // HeaderFijo mide el alto real y lo publica en --alto-header para lo que
    // se pega debajo (el buscador de /buscar).
    <HeaderFijo className="w-full bg-primary-400 border-b border-accent-300 px-4 py-3 sticky top-0 z-50">
      {/* Mobile: dos filas (logo + usuario, y abajo la ubicacion).
          Desde md: una sola fila logo | ubicacion | usuario. La fila 1 usa
          md:contents para que sus hijos pasen a ser parte de esta fila y el
          order acomoda la ubicacion en el medio. */}
      <div className="flex flex-col gap-3 max-w-7xl mx-auto w-full md:flex-row md:items-center md:gap-6">
        
        {/* Fila 1: Siempre visible, optimizada */}
        <div className="flex items-center justify-between w-full md:contents">
          <HeaderLogo />
          <div className="md:order-3">
            <HeaderNavUser />
          </div>
        </div>

    {/* Fila 2: Apéndice de ubicación */}
        <div className="w-full pb-0 px-0 md:order-2 md:flex-1 md:max-w-xl md:mx-auto"> {/* Menos padding para que esté más pegado */}
          <HeaderLocation />
        </div>
      </div>
    </HeaderFijo>
  );
}
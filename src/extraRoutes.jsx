/**
 * Navigation of the pages added with the + button.
 *   extraPages/addedPages.json : the list of added pages (name, address, file). The + button writes it.
 *   address = screen address + "/pages/" + slug       file = screens/extra/<file>
 * App.jsx puts each list inside that role's layout, so the header, sidebar and login check are the same.
 */
import React, { Suspense, lazy } from "react";
import { Route } from "react-router-dom";
import LoadingScreen from "./screens/common/LoadingScreen.jsx";
import savedPages from "./extraPages/addedPages.json";

const files = import.meta.glob("./screens/extra/*/*.jsx");
const fileKey = (page) => `./screens/extra/${page.file}`;

/** Added pages. A page whose file was deleted is skipped, so the app does not break. */
export const addedPages = savedPages.filter((page) => files[fileKey(page)]);

/** Routes of one role. */
function routesOf(role) {
  return addedPages.filter((p) => p.role === role).map((p) => {
    const Screen = lazy(files[fileKey(p)]);
    const path = `${p.page ? `${p.page}/` : ""}pages/${p.slug}`;
    return <Route key={path} path={path} element={<Suspense fallback={<LoadingScreen />}><Screen /></Suspense>} />;
  });
}

export const teacherExtraRoutes = routesOf("teacher");
export const adminExtraRoutes = routesOf("admin");
export const hodExtraRoutes = routesOf("hod");
export const directorExtraRoutes = routesOf("director");
export const graderExtraRoutes = routesOf("grader");
export const studentExtraRoutes = routesOf("student");

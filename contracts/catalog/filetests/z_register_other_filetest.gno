// PKGPATH: gno.land/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/sourdough/catalog/filetests/z_register_other_filetest

// Only the admin can register a template.
package z_register_other_filetest

import (
	"testing"

	"gno.land/p/nt/testutils/v0"
	"gno.land/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/sourdough/catalog"
)

func main(cur realm) {
	testing.SetRealm(testing.NewUserRealm(testutils.TestAddress("mallory")))
	catalog.Register(cross(cur), "guestbook", "1.0.0", "gno.land/r/x/guestbook", "0000000000000000000000000000000000000000000000000000000000000000", "Fake")
}

// Error:
// only the admin can register templates

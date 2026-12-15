// PKGPATH: gno.land/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/sourdough/members/filetests/z_list_filetest

// Members are listed in the order they joined.
package z_list_filetest

import (
	"testing"

	"gno.land/p/nt/testutils/v0"
	"gno.land/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/sourdough/members"
)

func main(cur realm) {
	testing.SetRealm(testing.NewUserRealm(testutils.TestAddress("alice")))
	members.Join(cross(cur), "alice")
	testing.SetRealm(testing.NewUserRealm(testutils.TestAddress("bob")))
	members.Join(cross(cur), "bob")
	println(members.Render("json"))
}

// Output:
// {"total":2,"page":1,"pages":1,"members":[{"address":"g1v9kxjcm9ta047h6lta047h6lta047h6lzd40gh","name":"alice","joined":123},{"address":"g1vfhkyh6lta047h6lta047h6lta047h6l03vdhu","name":"bob","joined":123}]}
